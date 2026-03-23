/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Service — Stores completed orders
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q115: BehaviorSubject for Order Storage ───
 *
 *   CONCEPT:
 *     BehaviorSubject<Order[]> stores the complete order list reactively.
 *     Any change (addOrder) emits a new array, and all subscribers
 *     (OrderHistoryComponent's | async template binding) update instantly.
 *
 *   INITIAL VALUE:
 *     We start with an empty array []. After a user completes a purchase,
 *     PaymentConfirmationComponent calls addOrder(), which creates a new
 *     Order object and emits [newOrder, ...existing].
 *
 *   WHY BehaviorSubject OVER A PLAIN ARRAY:
 *     - A plain `orders: Order[] = []` would work for synchronous access,
 *       but components would need to manually trigger change detection
 *       after addOrder(). With BehaviorSubject, the | async pipe in
 *       OrderHistoryComponent automatically re-renders when orders change.
 *     - BehaviorSubject enables the "reactive service" pattern (Q115) —
 *       the service is the single source of truth, components are passive
 *       consumers that just subscribe and render.
 *
 * ─── Q120: scan Operator (concept comparison) ───
 *
 *   CONCEPT:
 *     The RxJS `scan` operator accumulates values over time, similar to
 *     Array.reduce() but for Observables. It takes an accumulator function
 *     and an initial seed value:
 *
 *       actions$.pipe(
 *         scan((orders, action) => {
 *           switch(action.type) {
 *             case 'ADD': return [action.order, ...orders];
 *             case 'DELETE': return orders.filter(o => o.id !== action.id);
 *           }
 *         }, [])
 *       )
 *
 *   scan vs. BehaviorSubject:
 *     SIMILARITIES:
 *       Both maintain accumulated state over time.
 *       Both emit the latest state to subscribers.
 *     DIFFERENCES:
 *       scan — state derived from a stream of actions; pure functional; good
 *              when you have an event stream (like Redux/NgRx actions).
 *       BehaviorSubject — state mutated directly via .next(); simpler; good
 *              when the service is the sole writer and state changes are
 *              straightforward (add, find, list).
 *
 *   HERE: BehaviorSubject is simpler and sufficient. scan would be preferred
 *   if we had a stream of "order actions" (add, update status, delete).
 *
 * ─── Q128: providedIn: 'root' ───
 *
 *   CONCEPT:
 *     Registers this service as a SINGLETON in the root injector.
 *     The order history persists across route navigations within the
 *     same session — navigating from /orders to /shop and back doesn't
 *     lose the data (because the same service instance exists throughout).
 *
 *   WITHOUT providedIn: 'root' (e.g., component-level providers):
 *     If we used `providers: [OrderHistoryService]` in OrderHistoryComponent,
 *     a new instance would be created every time the user navigates to /orders,
 *     losing all previous order data. The root singleton ensures persistence.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { CartItem } from '../models/product.model';
import { PaymentData } from '../credit-card-payment/payment-state.service';
import { ShippingAddress } from '../models/address.model';

/**
 * Order model — represents a completed purchase.
 *
 * id:              Unique order reference (e.g., "ORD-ABCD1234")
 * date:            When the order was placed
 * items:           Snapshot of cart items at time of purchase
 * paymentData:     Card type, masked number, cardholder, expiry, amount
 * shippingAddress: Delivery address (null if not provided)
 * subtotal/tax/shipping/total: Financial breakdown
 * status:          Order lifecycle: confirmed → shipped → delivered
 */
export interface Order {
  id: string;
  date: Date;
  items: CartItem[];
  paymentData: PaymentData;
  shippingAddress: ShippingAddress | null;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  status: 'confirmed' | 'shipped' | 'delivered';
}

@Injectable({ providedIn: 'root' })  // Q128: Singleton — order history survives navigation
export class OrderHistoryService {
  /**
   * Q115: BehaviorSubject<Order[]> — starts empty, grows as user completes purchases.
   * Private to enforce unidirectional data flow (only addOrder can modify).
   */
  private ordersSubject = new BehaviorSubject<Order[]>([]);

  /** Public read-only stream. OrderHistoryComponent binds: `orders$ | async` */
  readonly orders$ = this.ordersSubject.asObservable();

  /**
   * Add a completed order. Called by PaymentConfirmationComponent.
   *
   * Omit<Order, 'id' | 'date' | 'status'>:
   *   The caller provides all Order fields EXCEPT id, date, and status,
   *   which are auto-generated here. This prevents callers from setting
   *   invalid IDs or backdating orders.
   *
   * [newOrder, ...current]:
   *   Newest order at the FRONT of the array — OrderHistoryComponent
   *   displays orders top-to-bottom (most recent first).
   *   This is an IMMUTABLE update — a new array, not mutation.
   *
   * @returns The created Order with generated id/date/status (for further use)
   */
  addOrder(order: Omit<Order, 'id' | 'date' | 'status'>): Order {
    const newOrder: Order = {
      ...order,
      id: 'ORD-' + Date.now().toString(36).toUpperCase(),  // Unique ID from timestamp
      date: new Date(),                                      // Current timestamp
      status: 'confirmed',                                   // All new orders start as confirmed
    };
    const current = this.ordersSubject.getValue();  // Q115: sync snapshot of current orders
    this.ordersSubject.next([newOrder, ...current]); // Immutable: newest first
    return newOrder;
  }

  /**
   * Find a specific order by ID. Used by InvoiceComponent (Q142).
   *
   * getValue() gives synchronous access — appropriate here because
   * InvoiceComponent needs the order once during ngOnInit, not as a stream.
   */
  getOrderById(id: string): Order | undefined {
    return this.ordersSubject.getValue().find(o => o.id === id);
  }

  /** Synchronous snapshot of all orders. */
  getOrders(): Order[] {
    return this.ordersSubject.getValue();
  }
}
