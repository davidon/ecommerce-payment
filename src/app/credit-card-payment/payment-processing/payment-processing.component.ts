import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { PaymentStateService } from '../payment-state.service';

/**
 * ═══════════════════════════════════════════════════════════════════
 * PaymentProcessingComponent — Step 4 of the 5-page checkout flow
 * ═══════════════════════════════════════════════════════════════════
 *
 * FEATURE: Simulates payment processing with a progress bar and
 *          animated spinner. Warns user not to close the page.
 *          Auto-advances to confirmation after processing completes.
 *
 * ANGULAR CONCEPTS DEMONSTRATED (Q&A references):
 * ───────────────────────────────────────────────────────────────────
 *  Q1  — @Component decorator: selector, template, styles, standalone: false
 *  Q3  — Lifecycle hooks: OnInit (start simulation), OnDestroy (cleanup)
 *  Q4  — Constructor DI: PaymentStateService injected
 *  Q7  — Property binding: [style.width] for progress bar percentage
 *  Q13 — *ngIf: conditional rendering of status messages
 *  Q51 — BehaviorSubject: reads progress$ from PaymentStateService
 *  Q54 — Service communication: shared service drives step transitions
 *  Q88 — OnDestroy cleanup: unsubscribes from observable, clears interval
 *  Q94 — NgModule: declared in CreditCardPaymentModule (feature module)
 * ───────────────────────────────────────────────────────────────────
 */
@Component({
  selector: 'app-payment-processing',
  templateUrl: './payment-processing.component.html',
  styleUrls: ['./payment-processing.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentProcessingComponent implements OnInit, AfterViewInit, OnDestroy {
  progress: number = 0;
  statusMessage: string = 'Connecting to payment gateway...';
  private subscription!: Subscription;
  private timer: ReturnType<typeof setInterval> | null = null;

  /**
   * Q88: static false (default) ViewChild is available in ngAfterViewInit.
   * We use it to set a11y attributes once the view has rendered.
   */
  @ViewChild('statusMessageEl') statusMessageEl?: ElementRef<HTMLElement>;

  /** Inject the shared service — same singleton instance used by all 3 pages */
  constructor(
    private paymentState: PaymentStateService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
  ) {}

  ngOnInit(): void {
    // READ from service: subscribe to progress updates
    this.subscription = this.paymentState.progress$.subscribe(
      (value: number) => {
        this.progress = value;

        /**
         * Q89: markForCheck() schedules this OnPush component for the next
         * CD pass. Cheaper than detectChanges() for frequent updates.
         */
        this.cdr.markForCheck();
      }
    );

    // Simulate processing: increment progress over ~3 seconds
    this.simulateProcessing();
  }

  ngAfterViewInit(): void {
    if (this.statusMessageEl) {
      this.statusMessageEl.nativeElement.setAttribute('aria-live', 'polite');
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    if (this.timer) { clearInterval(this.timer); }
  }

  /**
   * Simulates payment processing with realistic status messages.
   * In a real app, this would be replaced by an HTTP call to a payment API.
   */
  private simulateProcessing(): void {
    let elapsed: number = 0;
    const totalDuration: number = 3000;  // 3 seconds total
    const interval: number = 100;        // update every 100ms

    /**
     * Q89: runOutsideAngular avoids triggering global change detection for
     * every timer tick. We manually mark this component for check.
     */
    this.ngZone.runOutsideAngular(() => {
      this.timer = setInterval(() => {
        elapsed += interval;
        const percent: number = Math.min(Math.round((elapsed / totalDuration) * 100), 100);

        // WRITE to service: update progress so any subscriber can read it
        this.paymentState.updateProgress(percent);

        // Update status message at milestones
        if (percent < 30) {
          this.statusMessage = 'Connecting to payment gateway...';
        } else if (percent < 60) {
          this.statusMessage = 'Verifying card details...';
        } else if (percent < 90) {
          this.statusMessage = 'Processing payment...';
        } else {
          this.statusMessage = 'Finalizing transaction...';
        }

        this.cdr.markForCheck();

        if (percent >= 100) {
          if (this.timer) { clearInterval(this.timer); }

          // Re-enter Angular zone for router navigation side effects.
          setTimeout(() => {
            this.ngZone.run(() => {
              this.paymentState.completeProcessing();

              /**
               * Q89: detectChanges() runs an immediate local check.
               * Used once at completion to flush final 100% state instantly.
               */
              this.cdr.detectChanges();
            });
          }, 500);
        }
      }, interval);
    });
  }
}
