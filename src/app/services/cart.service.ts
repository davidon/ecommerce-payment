/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Cart Service — Shopping Cart State Management
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Manages the shopping cart state (items, quantities, totals) using
 *   reactive BehaviorSubject streams. Any component can inject this service
 *   to read or modify the cart without prop-drilling via @Input/@Output.
 *
 * Angular Concepts Demonstrated:
 *   - Q31 (providedIn: 'root'):  Singleton service available app-wide
 *     without needing to list it in any module's providers array.
 *   - Q34 (InjectionToken):  Injects ORDER_CONFIG for tax/shipping settings.
 *   - Q38 (BehaviorSubject):  Cart items stored in BehaviorSubject so new
 *     subscribers immediately get the current cart state.
 *   - Q51 (Observable vs Subject vs BehaviorSubject):  BehaviorSubject
 *     chosen over Subject because components need the CURRENT cart on init.
 *   - Q52 (pipe):  Computed observables (cartTotal$, itemCount$) derived
 *     from the items$ stream using pipe + map.
 *   - Q58 (async pipe):  Components subscribe in templates via | async
 *     for automatic unsubscription — no manual .subscribe() needed.
 *   - Q59 (shareReplay):  Not needed here because BehaviorSubject already
 *     multicasts and replays the last value. shareReplay would be used for
 *     cold Observables like HTTP calls (Q71).
 *   - Q82 (constructor vs ngOnInit):  Service constructor is where we
 *     initialise the BehaviorSubject with sample products. Services don't
 *     have ngOnInit — that's a component/directive lifecycle hook.
 *
 * Architecture:
 *   CartService ← injected by → ShoppingCartComponent (read/write)
 *                              → CheckoutComponent (read totals)
 *                              → PaymentStateService (read amount)
 *                              → AppComponent (read item count for badge)
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Injectable, Inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Product, CartItem,
  OrderConfig, ORDER_CONFIG,
  SAMPLE_PRODUCTS,
} from '../models/product.model';
import { MerchantService } from './merchant.service';

@Injectable({ providedIn: 'root' })
export class CartService {

  // ─── Private BehaviorSubject — the single source of truth (Q38) ───
  // Only this service can call .next() on it. Components read via the
  // public Observable (items$) to enforce unidirectional data flow.
  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);

  /**
   * Public Observable of cart items — components subscribe to this.
   * BehaviorSubject guarantees new subscribers get the current value
   * immediately (Q51), unlike a plain Subject which only emits future values.
   */
  items$: Observable<CartItem[]> = this.cartItemsSubject.asObservable();

  /**
   * Derived Observable: total number of items in cart (sum of all quantities).
   * Uses pipe() + map() operator (Q52) to transform the items stream.
   * Components can bind this in templates with | async (Q58).
   */
  itemCount$: Observable<number> = this.items$.pipe(
    map((items: CartItem[]) =>
      items.reduce((sum: number, item: CartItem) => sum + item.quantity, 0)
    ),
  );

  /**
   * Derived Observable: cart subtotal (before tax/shipping).
   * Pure transformation via pipe + map — recalculates whenever items change (Q52).
   */
  subtotal$: Observable<number> = this.items$.pipe(
    map((items: CartItem[]) =>
      items.reduce((sum: number, item: CartItem) => sum + (item.product.price * item.quantity), 0)
    ),
  );

  /**
   * Derived Observable: shipping cost — free above threshold (Q34 config).
   * Demonstrates combining config injection with reactive streams.
   */
  shipping$: Observable<number> = this.subtotal$.pipe(
    map((subtotal: number) =>
      subtotal >= this.config.freeShippingThreshold ? 0 : this.config.shippingCost
    ),
  );

  /**
   * Derived Observable: tax amount based on configured tax rate.
   */
  tax$: Observable<number> = this.subtotal$.pipe(
    map((subtotal: number) => +(subtotal * this.config.taxRate).toFixed(2)),
  );

  /**
   * Derived Observable: grand total = subtotal + tax + shipping.
   * Pipeline: items$ → subtotal → add tax + shipping.
   */
  total$: Observable<number> = this.items$.pipe(
    map((items: CartItem[]) => {
      const subtotal = items.reduce(
        (sum: number, item: CartItem) => sum + (item.product.price * item.quantity), 0
      );
      const tax = +(subtotal * this.config.taxRate).toFixed(2);
      const shipping = subtotal >= this.config.freeShippingThreshold ? 0 : this.config.shippingCost;
      return +(subtotal + tax + shipping).toFixed(2);
    }),
  );

  /** Full product catalogue — merchant-scoped via MerchantService */
  get products(): Product[] {
    const merchant = this.merchantService.getActiveMerchant();
    return merchant?.products ?? SAMPLE_PRODUCTS;
  }

  /**
   * Constructor — DI only (Q82).
   *
   * @Inject(ORDER_CONFIG) demonstrates injecting an InjectionToken (Q34).
   * The actual config values come from AppModule's providers array (Q35 useValue).
   *
   * Cart starts empty — items are added when user enters a merchant's shop.
   */
  constructor(
    @Inject(ORDER_CONFIG) private config: OrderConfig,
    private merchantService: MerchantService,
  ) {
    // Subscribe to active merchant changes to reset cart when switching merchants
    this.merchantService.activeMerchant$.subscribe(merchant => {
      if (merchant) {
        // Reset cart when merchant changes — pre-populate with first 2 products
        const products = merchant.products;
        const initialCart: CartItem[] = products.length >= 2
          ? [
              { product: products[0], quantity: 1 },
              { product: products[Math.min(2, products.length - 1)], quantity: 1 },
            ]
          : products.length === 1
            ? [{ product: products[0], quantity: 1 }]
            : [];
        this.cartItemsSubject.next(initialCart);
      }
    });
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Cart Mutation Methods ─────────────────────────────────
  // ═══════════════════════════════════════════════════════════
  // All methods follow the immutable update pattern (Q84):
  // create a NEW array reference instead of mutating the existing one.
  // This is critical for OnPush change detection (Q3, Q83) — Angular
  // only checks OnPush components when @Input() references change.

  /**
   * Add a product to the cart (or increment quantity if already in cart).
   * Creates a new array reference for OnPush compatibility (Q84).
   */
  addToCart(product: Product): void {
    const current = this.cartItemsSubject.getValue();
    const existingIndex = current.findIndex(
      (item: CartItem) => item.product.id === product.id
    );

    if (existingIndex >= 0) {
      // Product already in cart — increment quantity (immutable update)
      const updated = current.map((item: CartItem, i: number) =>
        i === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
      );
      this.cartItemsSubject.next(updated);
    } else {
      // New product — append to cart (spread creates new array reference)
      this.cartItemsSubject.next([...current, { product, quantity: 1 }]);
    }
  }

  /**
   * Remove a product from the cart entirely.
   * Uses filter() which always returns a new array (Q84 immutable).
   */
  removeFromCart(productId: number): void {
    const current = this.cartItemsSubject.getValue();
    const filtered = current.filter(
      (item: CartItem) => item.product.id !== productId
    );
    this.cartItemsSubject.next(filtered);
  }

  /**
   * Update the quantity of a specific cart item.
   * If quantity drops to 0, removes the item.
   * Creates a new array via map() for immutability (Q84).
   */
  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    const current = this.cartItemsSubject.getValue();
    const updated = current.map((item: CartItem) =>
      item.product.id === productId ? { ...item, quantity } : item
    );
    this.cartItemsSubject.next(updated);
  }

  /**
   * Clear all items from the cart.
   * Sets an empty array — all subscribers receive the update via BehaviorSubject.
   */
  clearCart(): void {
    this.cartItemsSubject.next([]);
  }

  /**
   * Synchronous snapshot of the current cart total.
   * Used by PaymentStateService when submitting payment.
   * BehaviorSubject.getValue() returns the current value without subscribing (Q51).
   */
  getCurrentTotal(): number {
    const items = this.cartItemsSubject.getValue();
    const subtotal = items.reduce(
      (sum: number, item: CartItem) => sum + (item.product.price * item.quantity), 0
    );
    const tax = +(subtotal * this.config.taxRate).toFixed(2);
    const shipping = subtotal >= this.config.freeShippingThreshold ? 0 : this.config.shippingCost;
    return +(subtotal + tax + shipping).toFixed(2);
  }
}
