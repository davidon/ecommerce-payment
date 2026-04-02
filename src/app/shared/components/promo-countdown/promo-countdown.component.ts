/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Promo Countdown Component (Standalone — Q1)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Flash-sale countdown timer displayed in the shopping cart header.
 *   Shows a live countdown to a sale deadline, encouraging purchase urgency.
 *   Disappears when the sale expires.
 *
 * Angular Concepts Demonstrated:
 *   - Q1  (standalone: true — manages its own dependencies):
 *       This component does NOT need to be declared in any NgModule.
 *       It imports its own dependencies (CommonModule) directly in the
 *       @Component decorator — like a PHP class with its own `use` statements.
 *       It can be used in templates of NgModule-based components by importing
 *       it directly in their @NgModule imports array.
 *
 *       standalone: true vs standalone: false (Q1):
 *         standalone: false → must be declared in a NgModule's declarations
 *         standalone: true  → self-contained; declare its own imports
 *
 *   - Q9  (OnPush):
 *       Timer updates the display every second via setInterval. We use
 *       ChangeDetectorRef.markForCheck() to trigger CD for OnPush components
 *       on interval callbacks which run outside Angular's zone detection.
 *
 *   - Q81 / Q82 (ngOnInit / ngOnDestroy):
 *       Timer starts in ngOnInit; cleared in ngOnDestroy to prevent leaks.
 *
 * Usage (in a non-standalone parent's template):
 *   <!-- First import PromoCountdownComponent in the parent's NgModule -->
 *   <app-promo-countdown
 *     [saleEndTime]="flashSaleDeadline"
 *     [promoLabel]="'Flash Sale — Up to 40% Off!'"
 *   ></app-promo-countdown>
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-promo-countdown',
  templateUrl: './promo-countdown.component.html',
  styleUrls: ['./promo-countdown.component.scss'],

  /**
   * Q1 (standalone: true):
   * This component is self-contained. It imports CommonModule directly
   * instead of relying on a parent NgModule to provide it.
   * Any NgModule-based component can use it by adding PromoCountdownComponent
   * to that module's `imports` array (not `declarations` — standalone components
   * are imported, not declared).
   */
  standalone: true,
  imports: [CommonModule],

  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromoCountdownComponent implements OnInit, OnDestroy {

  /**
   * Sale deadline as a Date object.
   * Parent sets this — e.g. new Date(Date.now() + 2 * 60 * 60 * 1000) for 2h.
   */
  @Input() saleEndTime!: Date;

  /** Marketing label shown above the timer */
  @Input() promoLabel: string = '🔥 Flash Sale — Limited Time Only!';

  /** Discount badge text shown alongside the label */
  @Input() discountBadge: string = 'UP TO 40% OFF';

  hours: string = '00';
  minutes: string = '00';
  seconds: string = '00';
  isExpired: boolean = false;

  private intervalId?: ReturnType<typeof setInterval>;

  constructor(private cdr: ChangeDetectorRef) {}

  /** Q82 (ngOnInit): start the countdown timer */
  ngOnInit(): void {
    this.tick();
    // Update every second
    this.intervalId = setInterval(() => {
      this.tick();
      /**
       * Q9 (markForCheck with OnPush):
       * setInterval runs outside Angular's change detection zone.
       * With OnPush, Angular won't automatically check this component on
       * each interval. markForCheck() tells Angular to include this component
       * in the next CD cycle so the template updates with the new time values.
       */
      this.cdr.markForCheck();
    }, 1000);
  }

  /** Q82 (ngOnDestroy): clear interval to prevent memory leaks */
  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private tick(): void {
    const now = Date.now();
    const end = this.saleEndTime?.getTime() ?? now;
    const diff = Math.max(0, end - now);

    if (diff === 0) {
      this.isExpired = true;
      if (this.intervalId) clearInterval(this.intervalId);
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    this.hours   = String(h).padStart(2, '0');
    this.minutes = String(m).padStart(2, '0');
    this.seconds = String(s).padStart(2, '0');
  }
}
