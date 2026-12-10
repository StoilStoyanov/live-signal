import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  AttributionControl,
  GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from 'maplibre-gl';

import { TILE_STYLE_URL } from '../config';
import type { LngLatPoint, Outage } from '../core/outage.model';
import { OUTAGES_SOURCE_ID, addOutageLayers, toFeatureCollection } from './map-layers';

/** The bundler cannot follow maplibre's worker URL, so the worker is copied as an asset (see angular.json). */
const WORKER_FILE = 'maplibre-gl-worker.mjs';

/** The only component that touches MapLibre (AD-5). It never computes status. */
@Component({
  selector: 'app-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #container class="map"></div>`,
  styles: `
    :host { display: block; width: 100%; height: 100%; }
    .map { width: 100%; height: 100%; }
  `,
})
export class MapComponent {
  /** Non-ended outages to draw. */
  readonly outages = input.required<readonly Outage[]>();
  readonly home = input<LngLatPoint | null>(null);
  readonly selectedPoint = input<LngLatPoint | null>(null);
  /** Read once when the map is created. */
  readonly initialCenter = input.required<LngLatPoint>();
  readonly initialZoom = input.required<number>();

  readonly pointClicked = output<LngLatPoint>();

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('container');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private map: MapLibreMap | null = null;
  private readonly styleReady = signal(false);
  private homeMarker: Marker | null = null;
  private selectedMarker: Marker | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => this.createMap());

    effect(() => {
      const outages = this.outages();
      if (!this.styleReady()) return;
      void this.map?.getSource<GeoJSONSource>(OUTAGES_SOURCE_ID)?.setData(toFeatureCollection(outages));
    });

    effect(() => {
      const home = this.home();
      this.homeMarker = this.placeMarker(this.homeMarker, home, () => this.createHomeMarker());
    });

    effect(() => {
      const point = this.selectedPoint();
      this.selectedMarker = this.placeMarker(
        this.selectedMarker,
        point,
        () => new Marker({ color: '#1D4ED8', scale: 0.85 }),
      );
    });

    inject(DestroyRef).onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.map?.remove();
      this.map = null;
    });
  }

  private createMap(): void {
    setWorkerUrl(new URL(WORKER_FILE, document.baseURI).href);

    const map = new MapLibreMap({
      container: this.container().nativeElement,
      style: TILE_STYLE_URL,
      center: this.initialCenter(),
      zoom: this.initialZoom(),
      attributionControl: false,
    });
    map.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      addOutageLayers(map, this.outages());
      this.styleReady.set(true);
    });
    map.on('click', (e) => {
      const { lng, lat } = e.lngLat.wrap();
      this.pointClicked.emit([lng, lat]);
    });
    map.getCanvas().style.cursor = 'crosshair';

    this.map = map;
    // Markers may have been requested before the map existed.
    this.homeMarker = this.placeMarker(this.homeMarker, this.home(), () => this.createHomeMarker());
    this.selectedMarker = this.placeMarker(
      this.selectedMarker,
      this.selectedPoint(),
      () => new Marker({ color: '#1D4ED8', scale: 0.85 }),
    );
    // Keep the canvas sized to its container (e.g. when the bottom sheet appears).
    this.resizeObserver = new ResizeObserver(() => map.resize());
    this.resizeObserver.observe(this.host.nativeElement);
  }

  private placeMarker(marker: Marker | null, point: LngLatPoint | null, create: () => Marker): Marker | null {
    if (!this.map) return marker;
    if (!point) {
      marker?.remove();
      return null;
    }
    if (marker) return marker.setLngLat(point);
    return create().setLngLat(point).addTo(this.map);
  }

  private createHomeMarker(): Marker {
    const el = document.createElement('div');
    el.className = 'home-marker';
    el.title = 'Saved home';
    el.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 3 2 12h3v8h6v-6h2v6h6v-8h3z"/></svg>';
    return new Marker({ element: el, anchor: 'center' });
  }
}
