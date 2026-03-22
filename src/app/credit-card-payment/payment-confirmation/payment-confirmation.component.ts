import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { PaymentStateService, PaymentData } from '../payment-state.service';

/**
 * Page 3: Payment Confirmation
 *
 * Reads payment data from PaymentStateService (shared BehaviorSubject).
 * Displays a success message with transaction details: card type, masked
 * card number, cardholder name, amount, and a transaction reference.
 *
 * Demonstrates reading from a shared service — this component gets its
 * data entirely from the service, not from @Input() props.
 */
@Component({
  selector: 'app-payment-confirmation',
  templateUrl: './payment-confirmation.component.html',
  styleUrls: ['./payment-confirmation.component.scss'],
  standalone: false,
})
export class PaymentConfirmationComponent implements OnInit, OnDestroy {
  paymentData: PaymentData | null = null;
  transactionRef: string = '';
  private subscription!: Subscription;

  /** Inject the shared service — same singleton instance used by all 3 pages */
  constructor(private paymentState: PaymentStateService) {}

  ngOnInit(): void {
    // READ from service: subscribe to payment data
    this.subscription = this.paymentState.paymentData$.subscribe(
      (data: PaymentData | null) => {
        this.paymentData = data;
      }
    );

    // Generate a fake transaction reference
    this.transactionRef = 'TXN-' + Date.now().toString(36).toUpperCase()
      + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  /** Reset the flow back to the payment form for a new payment */
  makeNewPayment(): void {
    this.paymentState.reset();
  }
}
