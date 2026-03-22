import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Payment data payload — passed from the payment form through processing to confirmation.
 * Stored in the shared service so all 3 pages can access it without prop drilling.
 */
export interface PaymentData {
  cardNumber: string;       // Raw digits (no spaces)
  maskedCardNumber: string; // e.g. "**** **** **** 3456"
  expiry: string;           // MM/YY
  cardHolder: string;
  amount: number;
  cardType: string;         // "Visa", "Amex", etc.
}

/**
 * The three pages of the payment flow.
 * Stored in BehaviorSubject so any component can read/update the current step.
 */
export type PaymentStep = 'form' | 'processing' | 'confirmation';

/**
 * Shared service that holds payment state across the 3-page flow.
 *
 * This demonstrates the BehaviorSubject pattern for component communication:
 * - CreditCardPaymentComponent (form) → writes payment data and advances step
 * - PaymentProcessingComponent → reads step, simulates processing, advances step
 * - PaymentConfirmationComponent → reads payment data to display results
 *
 * All three components inject this same singleton service.
 * No @Input()/@Output() prop drilling needed between them.
 */
@Injectable({ providedIn: 'root' })
export class PaymentStateService {

  // ─── Current step (which page to show) ──────────────────────
  private stepSubject = new BehaviorSubject<PaymentStep>('form');
  /** Observable stream of the current step — components subscribe to know which page is active */
  step$: Observable<PaymentStep> = this.stepSubject.asObservable();

  // ─── Payment data (form → processing → confirmation) ───────
  private paymentDataSubject = new BehaviorSubject<PaymentData | null>(null);
  /** Observable stream of payment data — confirmation page subscribes to display details */
  paymentData$: Observable<PaymentData | null> = this.paymentDataSubject.asObservable();

  // ─── Processing progress (0–100) ───────────────────────────
  private progressSubject = new BehaviorSubject<number>(0);
  /** Observable stream of processing progress percentage */
  progress$: Observable<number> = this.progressSubject.asObservable();

  /**
   * Called by the payment form on submit.
   * Stores the payment data and moves to the processing step.
   */
  submitPayment(data: PaymentData): void {
    this.paymentDataSubject.next(data);
    this.progressSubject.next(0);
    this.stepSubject.next('processing');
  }

  /** Update the processing progress bar (0–100) */
  updateProgress(percent: number): void {
    this.progressSubject.next(percent);
  }

  /** Move to the confirmation step after processing completes */
  completeProcessing(): void {
    this.progressSubject.next(100);
    this.stepSubject.next('confirmation');
  }

  /** Reset everything back to the form for a new payment */
  reset(): void {
    this.paymentDataSubject.next(null);
    this.progressSubject.next(0);
    this.stepSubject.next('form');
  }
}
