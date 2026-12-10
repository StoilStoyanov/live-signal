import { Injectable, signal } from '@angular/core';

import { HOME_STORAGE_KEY } from '../config';
import type { LngLatPoint } from './outage.model';

/** Parses a stored home value; anything unexpected means "no home" (AD-7, S7). */
export function parseHome(raw: string | null): LngLatPoint | null {
  if (raw === null) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return null;
    const { lng, lat } = v as Record<string, unknown>;
    if (typeof lng !== 'number' || typeof lat !== 'number') return null;
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) return null;
    return [lng, lat];
  } catch {
    return null;
  }
}

/** The saved home, kept in localStorage under a versioned key. */
@Injectable({ providedIn: 'root' })
export class HomeLocationService {
  private readonly _home = signal<LngLatPoint | null>(this.read());
  readonly home = this._home.asReadonly();

  set(point: LngLatPoint): void {
    const [lng, lat] = point;
    try {
      localStorage.setItem(HOME_STORAGE_KEY, JSON.stringify({ lng, lat }));
    } catch (err) {
      console.warn('Could not save home location', err);
    }
    this._home.set([lng, lat]);
  }

  private read(): LngLatPoint | null {
    try {
      return parseHome(localStorage.getItem(HOME_STORAGE_KEY));
    } catch {
      return null;
    }
  }
}
