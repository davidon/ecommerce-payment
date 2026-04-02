/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Payment State Service — Multi-Page Flow State Management
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Central state management for the entire purchase flow:
 *   Cart → Checkout → Payment → Processing → Confirmation.
 *   Holds the current step, payment data, shipping address, and processing
 *   progress — all as BehaviorSubject streams that any component can subscribe to.
 *
 * Angular Concepts Demonstrated:
 *   - Q31 (providedIn: 'root'):  Singleton service — ONE instance shared across
 *     all components. No need to add it to any module's providers array.
 *   - Q38 (BehaviorSubject):  Chosen over plain Subject because new subscribers
 *     immediately receive the CURRENT value. A Subject only emits future values —
 *     if a component subscribes after step was set to 'checkout', it would miss
 *     the event with Subject but receive 'checkout' immediately with BehaviorSubject.
 *   - Q51 (Observable vs Subject vs BehaviorSubject):  BehaviorSubject requires
 *     an initial value and always has a current value accessible via getValue().
 *   - Q58 (async pipe):  Components bind to the public Observable streams
 *     (step$, paymentData$, etc.) using | async in templates for auto-unsubscription.
 *   - Q82 (constructor vs ngOnInit):  Services don't have ngOnInit — initialisation
 *     goes in the constructor. But we keep the constructor minimal (DI-only pattern)
 *     and initialise BehaviorSubjects with default values at declaration.
 *
 * Architecture:
 *   PaymentStateService is injected by ALL page components:
 *     ShoppingCartComponent  → reads item count, navigates to checkout
 *     CheckoutComponent      → stores shipping address, navigates to payment
 *     CreditCardPaymentComponent → submits payment data, navigates to processing
 *     PaymentProcessingComponent → updates progress, navigates to confirmation
 *     PaymentConfirmationComponent → reads payment data + address for receipt
 *     AppComponent            → reads step$ to determine which page to render
 *
 *   This replaces @Input()/@Output() prop-drilling across non-parent-child
 *   components. In a production app with many features, you might use NgRx
 *   or Akita instead, but BehaviorSubject is perfect for small-to-medium apps.
 *
 *   In production with routing (Q61-Q70), each step would be a route, and this
 *   service would provide route guards (Q65 canActivate) to prevent skipping steps.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ShippingAddress } from '../models/address.model';

/**
 * Payment data payload — passed from the payment form through processing to confirmation.
 * Stored in the shared service so all 5 pages can access it without prop drilling.
 *
 * SECURITY (PCI-DSS compliance):
 *   - cardNumber stores ONLY the masked version (e.g. "**** **** **** 3456").
 *     The raw PAN is NEVER persisted in application state, services, or order history.
 *   - CVV is NEVER stored — it is used transiently in the form and sent directly
 *     to the payment gateway / tokenization provider, then discarded.
 *   - In production, replace cardNumber entirely with a PSP token (Stripe, Braintree).
 *
 *   Before (INSECURE):  { cardNumber: '4111111111111111', ... }
 *   After  (SECURE):    { cardNumber: '**** **** **** 1111', cardBrand: 'Visa', ... }
 */
export interface PaymentData {
  cardNumber: string;       // MASKED digits only (e.g. "**** **** **** 3456") — never raw PAN
  maskedCardNumber: string; // Same masked format — kept for backward compat display
  expiry: string;           // MM/YY
  cardHolder: string;
  amount: number;
  cardType: string;         // "Visa", "Amex", etc.
}

/**
 * The five pages of the purchase flow.
 * Stored in BehaviorSubject so any component can read/update the current step.
 *
 * Flow: cart → checkout → form → processing → confirmation
 *
 * Q38 (BehaviorSubject): The step value is always available — new subscribers
 * get the current step immediately without waiting for a navigation event.
 */
export type PaymentStep = 'cart' | 'checkout' | 'form' | 'processing' | 'confirmation';

/**
 * Ordered step definitions for the progress indicator.
 * Used by AppComponent to determine step index for the StepNavigatorComponent.
 */
export const STEP_ORDER: PaymentStep[] = ['cart', 'checkout', 'form', 'processing', 'confirmation'];

@Injectable({ providedIn: 'root' })  // Q31: singleton, available app-wide
export class PaymentStateService {

  // ─── Current step (which page to show) ──────────────────────
  // Q38: BehaviorSubject starts with 'cart' — the first page in the flow.
  private stepSubject = new BehaviorSubject<PaymentStep>('cart');
  /** Observable stream of the current step — subscribed via async pipe (Q58) in AppComponent */
  step$: Observable<PaymentStep> = this.stepSubject.asObservable();

  // ─── Payment data (form → processing → confirmation) ───────
  private paymentDataSubject = new BehaviorSubject<PaymentData | null>(null);
  /** Observable stream of payment data — confirmation page subscribes to display details */
  paymentData$: Observable<PaymentData | null> = this.paymentDataSubject.asObservable();

  // ─── Shipping address (checkout → confirmation) ────────────
  private shippingAddressSubject = new BehaviorSubject<ShippingAddress | null>(null);
  /** Observable stream of shipping address — confirmation page reads for display */
  shippingAddress$: Observable<ShippingAddress | null> = this.shippingAddressSubject.asObservable();

  // ─── Processing progress (0–100) ───────────────────────────
  private progressSubject = new BehaviorSubject<number>(0);
  /** Observable stream of processing progress percentage */
  progress$: Observable<number> = this.progressSubject.asObservable();

  // ═══════════════════════════════════════════════════════════
  // ─── Navigation Methods ────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Navigate to a specific step directly.
   * Used by ShoppingCartComponent, CheckoutComponent, and CreditCardPaymentComponent
   * to move forward/backward in the flow.
   *
   * In production with routing (Q61, Q69), this would call router.navigate()
   * instead of updating a BehaviorSubject. The guard pattern (Q65 canActivate)
   * would prevent users from skipping steps.
   */
  goToStep(step: PaymentStep): void {
    this.stepSubject.next(step);
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Checkout Methods ──────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Store the shipping address collected from the checkout form.
   * Called by CheckoutComponent.proceedToPayment().
   */
  setShippingAddress(address: ShippingAddress): void {
    this.shippingAddressSubject.next(address);
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Payment Methods ──────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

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

  /**
   * Reset everything back to the cart for a new order.
   * Clears payment data, shipping address, and progress.
   */
  reset(): void {
    this.paymentDataSubject.next(null);
    this.shippingAddressSubject.next(null);
    this.progressSubject.next(0);
    this.stepSubject.next('cart');
  }
}
