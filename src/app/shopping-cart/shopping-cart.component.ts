/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Shopping Cart Component
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Displays the shopping cart with product list, quantity controls,
 *   product catalogue browser, order summary (subtotal, tax, shipping, total),
 *   and navigation to checkout.
 *
 * Angular Concepts Demonstrated:
 *   - Q3 / Q83 / Q84 (OnPush Change Detection):
 *       Uses ChangeDetectionStrategy.OnPush for performance. Only re-renders
 *       when Observable data (via async pipe) emits new values. All cart data
 *       flows through CartService BehaviorSubjects (Q38), which emit new
 *       array REFERENCES on every change (immutable update pattern, Q84).
 *
 *   - Q22 (*ngFor with iteration):
 *       Iterates over cart items and products catalogue. Each *ngFor uses
 *       trackBy (Q85) to avoid unnecessary DOM re-creation.
 *
 *   - Q85 (trackBy):
 *       trackByProductId returns the product's unique ID as the identity key.
 *       Without trackBy, Angular destroys and recreates ALL list items when
 *       the array reference changes. With trackBy, only changed items update.
 *       Performance impact: 100 items with 1 change → 1 DOM update vs 100.
 *
 *   - Q58 (async pipe):
 *       All observables from CartService are consumed via | async in the template.
 *       The async pipe automatically subscribes on init and unsubscribes on destroy,
 *       preventing memory leaks. No manual .subscribe() calls needed.
 *
 *   - Q7 (ng-template with *ngIf;else):
 *       Shows empty cart message when no items, product list when items exist.
 *       Uses <ng-template #emptyCart> as the else branch.
 *
 *   - Q20 (ng-container):
 *       Groups *ngIf and *ngFor without adding extra DOM elements.
 *       <ng-container> is a logical grouping that doesn't render to the DOM.
 *
 *   - Q25 / Q26 (appHighlight directive):
 *       Applied to cart rows for hover highlight effect. The directive uses
 *       @HostListener for mouseenter/mouseleave and @HostBinding for style.
 *
 *   - Q17 (currencyFormat pipe):
 *       Custom pipe formats prices: {{ price | currencyFormat }} → "$79.99"
 *
 *   - Q15 (ngStyle):
 *       Dynamically sets opacity on out-of-stock products.
 *
 *   - Q82 (constructor vs ngOnInit):
 *       Constructor used only for DI. ngOnInit used for initialization logic.
 *
 *   - Q54 (takeUntil):
 *       Demonstrates the takeUntil pattern for manual subscriptions. Though
 *       this component uses async pipe (which auto-unsubscribes), the pattern
 *       is shown in comments for subscriptions that need manual cleanup.
 *
 * Architecture:
 *   ShoppingCartComponent ← injects → CartService (BehaviorSubject state)
 *                         ← injects → PaymentStateService (step navigation)
 *   Step: 'cart' in the PaymentStep flow.
 *   Data binding: mostly one-way via async pipe. Quantity updates trigger
 *   CartService methods which emit new state via BehaviorSubject.next().
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { CartService } from '../services/cart.service';
import { PaymentStateService } from '../credit-card-payment/payment-state.service';
import { Product, CartItem } from '../models/product.model';

@Component({
  selector: 'app-shopping-cart',
  templateUrl: './shopping-cart.component.html',
  styleUrls: ['./shopping-cart.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Q3, Q83, Q84
})
export class ShoppingCartComponent implements OnInit, OnDestroy {

  /**
   * Q54 (takeUntil for unsubscribing):
   * The destroy$ Subject is used with takeUntil() to automatically complete
   * all manual subscriptions when the component is destroyed. This prevents
   * memory leaks from forgotten unsubscribe() calls.
   *
   * Pattern:
   *   someObservable$.pipe(takeUntil(this.destroy$)).subscribe(...)
   *   In ngOnDestroy: this.destroy$.next(); this.destroy$.complete();
   *
   * Note: In THIS component, we use async pipe (Q58) instead, which
   * handles unsubscription automatically. The destroy$ pattern is shown
   * for cases where you need manual subscriptions (e.g. side effects).
   */
  private destroy$ = new Subject<void>();

  /** Available products catalogue — not an Observable, just a static array */
  availableProducts: Product[] = [];

  /**
   * Constructor — DI only (Q82).
   * CartService is a singleton (providedIn: 'root', Q31) — same instance
   * shared with CheckoutComponent, AppComponent, etc.
   */
  constructor(
    public cartService: CartService,    // public: accessed in template via async pipe
    private paymentState: PaymentStateService,
  ) {}

  /**
   * Q81 / Q82 (ngOnInit):
   * Initialization logic goes here, NOT in the constructor.
   * @Input() values are available here (though this component doesn't use any).
   * Safe place to load data, set up subscriptions, etc.
   */
  ngOnInit(): void {
    this.availableProducts = this.cartService.products;
  }

  /**
   * Q81 (ngOnDestroy):
   * Cleanup hook. Called when Angular destroys this component.
   * Signals the destroy$ Subject to complete all takeUntil subscriptions.
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Cart Item Actions ─────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Increment quantity for a cart item.
   * Calls CartService which creates a new array reference (Q84 immutable)
   * and emits via BehaviorSubject.next() — all subscribers get the update.
   */
  incrementQuantity(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity + 1);
  }

  /**
   * Decrement quantity for a cart item.
   * If quantity reaches 0, CartService removes the item entirely.
   */
  decrementQuantity(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity - 1);
  }

  /** Remove an item from the cart entirely */
  removeItem(productId: number): void {
    this.cartService.removeFromCart(productId);
  }

  /** Add an available product to the cart */
  addToCart(product: Product): void {
    this.cartService.addToCart(product);
  }

  /** Navigate to checkout step via the shared PaymentStateService */
  proceedToCheckout(): void {
    this.paymentState.goToStep('checkout');
  }

  // ═══════════════════════════════════════════════════════════
  // ─── trackBy Functions (Q85) ───────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Q85 (trackBy in *ngFor):
   * Returns a unique identifier for each cart item so Angular can track
   * which DOM nodes to reuse vs recreate when the array changes.
   *
   * Without trackBy: changing any item quantity → all <div> elements destroyed + recreated.
   * With trackBy: only the changed <div> is updated → much better performance.
   */
  trackByProductId(index: number, item: CartItem): number {
    return item.product.id;
  }

  /** trackBy for the products catalogue list */
  trackByProduct(index: number, product: Product): number {
    return product.id;
  }
}
