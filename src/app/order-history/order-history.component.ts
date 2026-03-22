/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Component — View past orders
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q101 (ng-template):     Reusable status badge template.
 * Q108 (ng-container):    Grouping without extra DOM.
 * Q116 (takeUntil):       Cleanup on destroy.
 * Q135 (timeAgo pipe):    Relative date display for order dates.
 * Q136 (currencyFormat):  Format order totals.
 * Q137 (OnPush):          Performance optimization.
 * Q142 (Router):          Navigate to invoice via routerLink.
 */

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderHistoryService, Order } from '../services/order-history.service';

@Component({
  selector: 'app-order-history',
  templateUrl: './order-history.component.html',
  styleUrls: ['./order-history.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderHistoryComponent {
  orders$: Observable<Order[]> = this.orderHistoryService.orders$;

  constructor(private orderHistoryService: OrderHistoryService) {}

  trackByOrderId(index: number, order: Order): string {
    return order.id;
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'confirmed': return '✅';
      case 'shipped': return '🚚';
      case 'delivered': return '📦';
      default: return '📋';
    }
  }
}
