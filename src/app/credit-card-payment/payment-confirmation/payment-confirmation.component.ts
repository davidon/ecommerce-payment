/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Payment Confirmation Component — Step 5 of 5 (Final Page)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Displays a success receipt with transaction details, payment info,
 *   and shipping address. Provides a "Start New Order" button to reset
 *   the entire flow back to the cart.
 *
 * Angular Concepts Demonstrated:
 *   - Q38 (BehaviorSubject read):  Reads payment data and shipping address
 *     from PaymentStateService. Data was written by earlier step components.
 *   - Q54 (takeUntil):  Uses takeUntil(destroy$) for subscription cleanup
 *     instead of manual unsubscribe — more robust for multiple subscriptions.
 *   - Q16 (safe navigation):  Template uses ?. for null-safe access to
 *     paymentData and shippingAddress properties.
 *   - Q14 (ngClass):  Dynamic card type badge class based on card brand.
 *   - Q17 (currencyFormat pipe):  Custom pipe for amount display.
 *   - Q81 (lifecycle):  OnInit (subscribe), OnDestroy (cleanup).
 *
 * Architecture:
 *   Reads from PaymentStateService — all data populated by earlier steps.
 *   "Start New Order" calls reset() which navigates back to 'cart' step
 *   and clears all saved data (payment, address, progress).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { PaymentStateService, PaymentData } from '../payment-state.service';
import { ShippingAddress } from '../../models/address.model';
import { CartService } from '../../services/cart.service';
import { OrderHistoryService, Order } from '../../services/order-history.service';
import { MerchantService } from '../../services/merchant.service';

@Component({
  selector: 'app-payment-confirmation',
  templateUrl: './payment-confirmation.component.html',
  styleUrls: ['./payment-confirmation.component.scss'],
  standalone: false,
})
export class PaymentConfirmationComponent implements OnInit, OnDestroy {
  paymentData: PaymentData | null = null;
  shippingAddress: ShippingAddress | null = null;
  transactionRef: string = '';

  /** Q54: Destroy signal for takeUntil subscription cleanup */
  private destroy$ = new Subject<void>();
  private orderSaved = false;

  constructor(
    private paymentState: PaymentStateService,
    private cartService: CartService,
    private orderHistory: OrderHistoryService,
    private router: Router,
    private merchantService: MerchantService,
  ) {}

  ngOnInit(): void {
    // Q54: takeUntil automatically unsubscribes when destroy$ emits
    this.paymentState.paymentData$.pipe(
      takeUntil(this.destroy$),
    ).subscribe((data: PaymentData | null) => {
      this.paymentData = data;
    });

    // Read shipping address from shared service
    this.paymentState.shippingAddress$.pipe(
      takeUntil(this.destroy$),
    ).subscribe((address: ShippingAddress | null) => {
      this.shippingAddress = address;
    });

    // Generate a fake transaction reference
    this.transactionRef = 'TXN-' + Date.now().toString(36).toUpperCase()
      + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();

    // Save the completed order to OrderHistoryService
    this.saveOrder();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Persist the completed order to OrderHistoryService so it appears
   * in the Order History page and can be viewed as an Invoice.
   */
  private saveOrder(): void {
    if (this.orderSaved || !this.paymentData) return;
    this.orderSaved = true;

    const total = this.cartService.getCurrentTotal();

    const order: Order = {
      id: this.transactionRef,
      date: new Date(),
      items: [],
      // SECURITY (PCI-DSS): Persist ONLY masked card data — never raw PAN or CVV.
      // paymentData.cardNumber already contains only the masked form
      // (set by credit-card-payment.component.ts on submit).
      paymentData: { ...this.paymentData },
      shippingAddress: this.shippingAddress ? { ...this.shippingAddress } : null,
      subtotal: total,
      tax: 0,
      shipping: 0,
      total,
      status: 'confirmed',
    };

    this.orderHistory.addOrder(order);
  }

  /**
   * Reset the entire flow — clears cart, payment data, address,
   * and navigates to order history (Q141 Router navigation).
   */
  startNewOrder(): void {
    this.cartService.clearCart();
    this.paymentState.reset();
    const slug = this.merchantService.getActiveSlug();
    this.router.navigate(slug ? ['/m', slug, 'shop'] : ['/']);
  }
}
