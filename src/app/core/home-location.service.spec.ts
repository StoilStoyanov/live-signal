import { parseHome } from './home-location.service';

describe('parseHome', () => {
  it('reads a valid saved home as [lng, lat]', () => {
    expect(parseHome('{"lng":23.3,"lat":42.7}')).toEqual([23.3, 42.7]);
  });

  it('S7: treats a missing or corrupt saved home as unset', () => {
    for (const raw of [null, 'not json', '{', '[]', 'null', '{"lng":"23","lat":42}', '{"lng":500,"lat":42}']) {
      expect(parseHome(raw)).toBeNull();
    }
  });
});
