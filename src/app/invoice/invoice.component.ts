/**
 * ═══════════════════════════════════════════════════════════════════
 * Invoice Component — Printable invoice for a specific order
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q127 (Resolver pattern):    Data could be pre-fetched via resolver.
 * Q142 (route params):        Reads :orderId from ActivatedRoute.
 * Q137 (OnPush):              Performance optimization.
 * Q116 (takeUntil):           Cleanup on destroy.
 * Q108 (ng-container):        Grouping without extra DOM.
 */

import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrderHistoryService, Order } from '../services/order-history.service';

@Component({
  selector: 'app-invoice',
  templateUrl: './invoice.component.html',
  styleUrls: ['./invoice.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceComponent implements OnInit {
  order: Order | null = null;
  today = new Date();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private orderHistoryService: OrderHistoryService,
  ) {}

  ngOnInit(): void {
    // Q142 (route params): Read orderId from URL
    const orderId = this.route.snapshot.params['orderId'];
    if (orderId) {
      const found = this.orderHistoryService.getOrderById(orderId);
      if (found) {
        this.order = found;
      } else {
        this.router.navigate(['/orders']);
      }
    }
  }

  printInvoice(): void {
    window.print();
  }

  trackByIndex(index: number): number {
    return index;
  }
}
