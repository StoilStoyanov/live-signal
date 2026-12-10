import { TestBed } from '@angular/core/testing';

import sample from '../../../public/data/outages.json';
import { OutageDataService, isOutageFeature, parseOutageFile } from './outage-data.service';

describe('outages.json sample data', () => {
  it('parses and every feature validates against AD-2', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const json: unknown = sample;

    const { outages, skipped } = parseOutageFile(json);

    expect(skipped).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    expect(sample.features.every((f: unknown) => isOutageFeature(f))).toBe(true);
    expect(outages.length).toBe(sample.features.length);
    expect(outages.length).toBeGreaterThanOrEqual(8);
    expect(outages.length).toBeLessThanOrEqual(15);
    warn.mockRestore();
  });

  it('S5: skips an invalid feature and warns with its id', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const [valid] = sample.features;
    const invalid = { ...valid, properties: { ...valid.properties, id: 'bad-1', start: 'tomorrow' } };

    const { outages, skipped } = parseOutageFile({ ...sample, features: [valid, invalid] });

    expect(outages.map((o) => o.feature.properties.id)).toEqual([valid.properties.id]);
    expect(skipped).toEqual(['bad-1']);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('bad-1'));
    warn.mockRestore();
  });
});

describe('OutageDataService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function loadWith(response: () => Promise<Response>) {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(response));
    const service = TestBed.inject(OutageDataService);
    await vi.waitFor(() => expect(service.loaded()).toBe(true));
    return service;
  }

  it('S6: shows a load error when the file is missing', async () => {
    const service = await loadWith(async () => new Response('Not found', { status: 404 }));
    expect(service.loadError()).toBeTruthy();
    expect(service.outages()).toEqual([]);
  });

  it('S6: shows a load error when the file is not valid JSON', async () => {
    const service = await loadWith(async () => new Response('{ not json', { status: 200 }));
    expect(service.loadError()).toBeTruthy();
    expect(service.outages()).toEqual([]);
  });
});
