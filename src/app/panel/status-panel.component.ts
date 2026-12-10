import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { DISPLAY_TIME_ZONE } from '../config';
import type { LngLatPoint, Outage, OutageStatus, Status } from '../core/outage.model';

const TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: DISPLAY_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const STATUS_LABEL: Record<Status, string> = { now: 'Outage now', upcoming: 'Coming up', clear: 'No outage' };

export interface PanelOutage {
  outage: Outage;
  status: OutageStatus;
}

/** Status details for the selected point, plus "Save as home". Never imports maplibre-gl. */
@Component({
  selector: 'app-status-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!loaded()) {
      <p class="hint">Loading outages…</p>
    } @else if (point(); as p) {
      @if (failed()) {
      <header class="status status--unavailable">
        <span class="dot" aria-hidden="true"></span>
        <h2>Status unavailable</h2>
        @if (isHome()) { <span class="tag">Home</span> }
      </header>
      <p class="coords">{{ p[1].toFixed(5) }}, {{ p[0].toFixed(5) }}</p>
      <p class="hint">Outage data could not be loaded, so the status of this spot is unknown.</p>
      } @else {
      <header class="status" [class]="'status status--' + status()">
        <span class="dot" aria-hidden="true"></span>
        <h2>{{ label() }}</h2>
        @if (isHome()) { <span class="tag">Home</span> }
      </header>
      <p class="coords">{{ p[1].toFixed(5) }}, {{ p[0].toFixed(5) }}</p>

      @if (outages().length) {
        <ul class="outages">
          @for (item of outages(); track item.outage.feature.properties.id) {
            @let props = item.outage.feature.properties;
            <li class="outage" [class]="'outage outage--' + props.kind">
              <div class="outage__head">
                <span class="kind">{{ props.kind === 'planned' ? 'Planned maintenance' : 'Unplanned breakdown' }}</span>
                <span class="chip" [class]="'chip chip--' + item.status">{{ item.status === 'now' ? 'Now' : 'Upcoming' }}</span>
              </div>
              <p class="area" lang="bg">{{ props.area }}</p>
              <p class="reason" [attr.lang]="props.reason ? 'bg' : null">{{ props.reason ?? 'No reason given' }}</p>
              <dl class="times">
                <dt>Start</dt><dd>{{ format(props.start) }}</dd>
                <dt>Expected end</dt><dd>{{ props.end ? format(props.end) : 'Unknown' }}</dd>
              </dl>
            </li>
          }
        </ul>
      } @else {
        <p class="hint">No current or upcoming heating outage at this spot.</p>
      }
      }

      @if (!isHome()) {
        <button type="button" class="save" (click)="saveHome.emit(p)">Save as home</button>
      }
    } @else {
      <h2 class="title">Is your heating on?</h2>
      <p class="hint">Click your home on the map to check for heating outages now and coming up.</p>
    }
  `,
  styleUrl: './status-panel.component.scss',
})
export class StatusPanelComponent {
  readonly point = input<LngLatPoint | null>(null);
  readonly status = input<Status>('clear');
  readonly outages = input<readonly PanelOutage[]>([]);
  readonly isHome = input(false);
  readonly loaded = input(true);
  /** Outage data failed to load: the status is unknown, not clear. */
  readonly failed = input(false);

  readonly saveHome = output<LngLatPoint>();

  protected readonly label = computed(() => STATUS_LABEL[this.status()]);

  protected format(iso: string): string {
    return TIME_FORMAT.format(new Date(iso));
  }
}
