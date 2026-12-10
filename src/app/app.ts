import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';

import { DEFAULT_ZOOM, HOME_ZOOM, NOW_REFRESH_MS, SOFIA_CENTER } from './config';
import { HomeLocationService } from './core/home-location.service';
import type { LngLatPoint } from './core/outage.model';
import { OutageDataService } from './core/outage-data.service';
import { activeOutages, pointStatus, statusOf } from './core/outage-status';
import { MapComponent } from './map/map.component';
import { StatusPanelComponent } from './panel/status-panel.component';

/** Shell: holds `selectedPoint` and `now`, and wires the modules together with signals. */
@Component({
  selector: 'app-root',
  imports: [MapComponent, StatusPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly data = inject(OutageDataService);
  private readonly homeLocation = inject(HomeLocationService);

  protected readonly now = signal(new Date());
  protected readonly home = this.homeLocation.home;
  protected readonly loaded = this.data.loaded;
  protected readonly loadError = this.data.loadError;

  /** Opening behaviour (AD-7): a saved home is selected and centred at zoom 15. */
  private readonly openingHome = this.home();
  protected readonly initialCenter: LngLatPoint = this.openingHome ?? SOFIA_CENTER;
  protected readonly initialZoom = this.openingHome ? HOME_ZOOM : DEFAULT_ZOOM;
  protected readonly selectedPoint = signal<LngLatPoint | null>(this.openingHome);

  protected readonly visibleOutages = computed(() => activeOutages(this.data.outages(), this.now()));

  protected readonly selection = computed(() => {
    const point = this.selectedPoint();
    if (!point) return null;
    const now = this.now();
    const result = pointStatus(point, this.visibleOutages(), now);
    return {
      status: result.status,
      outages: result.outages.map((outage) => ({ outage, status: statusOf(outage, now) })),
    };
  });

  protected readonly isHomeSelected = computed(() => {
    const p = this.selectedPoint();
    const h = this.home();
    return !!p && !!h && p[0] === h[0] && p[1] === h[1];
  });

  constructor() {
    const timer = setInterval(() => this.now.set(new Date()), NOW_REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected onPointClicked(point: LngLatPoint): void {
    this.selectedPoint.set(point);
  }

  protected onSaveHome(point: LngLatPoint): void {
    this.homeLocation.set(point);
  }
}
