/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Service — Stores completed orders
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q115 (BehaviorSubject):  orders$ emits the full order history.
 * Q120 (scan pattern):  Could accumulate with scan, but BehaviorSubject
 *       with immutable updates achieves the same result more simply.
 * Q128 (providedIn: 'root'):  Singleton — order history persists
 *       across route navigations within the same session.
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { CartItem } from '../models/product.model';
import { PaymentData } from '../credit-card-payment/payment-state.service';
import { ShippingAddress } from '../models/address.model';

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

@Injectable({ providedIn: 'root' })
export class OrderHistoryService {
  private ordersSubject = new BehaviorSubject<Order[]>([]);
  readonly orders$ = this.ordersSubject.asObservable();

  addOrder(order: Omit<Order, 'id' | 'date' | 'status'>): Order {
    const newOrder: Order = {
      ...order,
      id: 'ORD-' + Date.now().toString(36).toUpperCase(),
      date: new Date(),
      status: 'confirmed',
    };
    const current = this.ordersSubject.getValue();
    this.ordersSubject.next([newOrder, ...current]); // newest first
    return newOrder;
  }

  getOrderById(id: string): Order | undefined {
    return this.ordersSubject.getValue().find(o => o.id === id);
  }

  getOrders(): Order[] {
    return this.ordersSubject.getValue();
  }
}
