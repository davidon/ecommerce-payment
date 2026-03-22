import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PaymentStateService } from '../payment-state.service';

/**
 * Page 2: Payment Processing
 *
 * Reads the current step from PaymentStateService (shared BehaviorSubject).
 * Simulates payment processing with a progress bar and warns the user
 * not to close the page. After processing completes, tells the service
 * to advance to the confirmation step.
 */
@Component({
  selector: 'app-payment-processing',
  templateUrl: './payment-processing.component.html',
  styleUrls: ['./payment-processing.component.scss'],
  standalone: false,
})
export class PaymentProcessingComponent implements OnInit, OnDestroy {
  progress: number = 0;
  statusMessage: string = 'Connecting to payment gateway...';
  private subscription!: Subscription;
  private timer: ReturnType<typeof setInterval> | null = null;

  /** Inject the shared service — same singleton instance used by all 3 pages */
  constructor(private paymentState: PaymentStateService) {}

  ngOnInit(): void {
    // READ from service: subscribe to progress updates
    this.subscription = this.paymentState.progress$.subscribe(
      (value: number) => { this.progress = value; }
    );

    // Simulate processing: increment progress over ~3 seconds
    this.simulateProcessing();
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

      if (percent >= 100) {
        if (this.timer) { clearInterval(this.timer); }
        // Small delay after 100% before moving to confirmation
        setTimeout(() => {
          this.paymentState.completeProcessing();
        }, 500);
      }
    }, interval);
  }
}
