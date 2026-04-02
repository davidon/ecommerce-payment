/**
 * ═══════════════════════════════════════════════════════════════════
 * Invoice Component — Printable invoice for a specific order
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q142: Reading Route Parameters ───
 *
 *   CONCEPT:
 *     Route params are dynamic URL segments defined with : prefix:
 *       { path: 'invoice/:orderId', component: InvoiceComponent }
 *     When the user navigates to /invoice/ORD-M1ABCD, Angular extracts:
 *       orderId = 'ORD-M1ABCD'
 *
 *   Reading params:
 *     route.snapshot.params['orderId']  — synchronous, one-time read
 *     route.paramMap (Observable)        — reactive stream of param changes
 *
 *   snapshot vs Observable:
 *     snapshot   — use when the SAME component instance won't be reused
 *                   for different params (most cases with route changes)
 *     paramMap   — use when exact same component stays mounted but params
 *                   change (e.g., /user/1 → /user/2 with routeReuseStrategy)
 *     We use snapshot because navigating to a different invoice ID creates
 *     a new InvoiceComponent instance (Angular destroys the old one).
 *
 *   Route params vs Query params:
 *     params:       /invoice/ORD-123      → route.snapshot.params['orderId']
 *     queryParams:  /invoice?id=ORD-123   → route.snapshot.queryParams['id']
 *     params are part of the route path (required), queryParams are optional.
 *
 * ─── Q127: Resolver Pattern (concept) ───
 *
 *   CONCEPT:
 *     A Resolver pre-fetches data BEFORE the route activates. The component
 *     receives fully loaded data in route.snapshot.data instead of loading
 *     it in ngOnInit.
 *
 *   HOW IT WOULD WORK:
 *     1. Route config: { resolve: { order: OrderResolver } }
 *     2. OrderResolver implements Resolve<Order> and returns an Observable
 *     3. Angular waits for the Observable to complete
 *     4. InvoiceComponent reads: this.route.snapshot.data['order']
 *
 *   vs. Loading in ngOnInit (current approach):
 *     Resolver — page doesn't render until data is ready (loading spinner
 *                on the ROUTER level, not the component level).
 *     ngOnInit — page renders immediately, component shows its own loading
 *                state. Simpler, more common in modern Angular apps.
 *
 *   WHY NOT USED HERE:
 *     The data is already in memory (OrderHistoryService BehaviorSubject).
 *     Resolvers are most useful for HTTP calls where you want to block
 *     navigation until the API responds.
 *
 * ─── Q137: OnPush Change Detection ───
 *
 *   Works here because:
 *     - order is set once in ngOnInit (not from an Observable)
 *     - No further data changes after initial load
 *     - Any user interaction (print button) is an event handler (trigger #2)
 *
 * ─── Q108: ng-container in template ───
 *
 *   Used in the template to conditionally show the shipping address section
 *   without adding an extra wrapper div. See invoice.component.html.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrderHistoryService, Order } from '../services/order-history.service';
import { MerchantService } from '../services/merchant.service';

@Component({
  selector: 'app-invoice',
  templateUrl: './invoice.component.html',
  styleUrls: ['./invoice.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Q137: Static data — no reactive changes
})
export class InvoiceComponent implements OnInit {
  order: Order | null = null;   // Loaded from OrderHistoryService in ngOnInit
  today = new Date();           // Invoice "printed on" date
  merchantSlug = '';            // For merchant-scoped route links

  constructor(
    private route: ActivatedRoute,    // Q142: Read :orderId from URL
    private router: Router,           // Navigate to /orders if order not found
    private orderHistoryService: OrderHistoryService,
    private merchantService: MerchantService,
  ) {
    this.merchantSlug = this.merchantService.getActiveSlug();
  }

  ngOnInit(): void {
    /**
     * Q142 (route.snapshot.params):
     *
     * route.snapshot is an ActivatedRouteSnapshot — a static, one-time
     * snapshot of the route at the moment this component was created.
     *
     * .params['orderId'] reads the :orderId segment from the URL.
     * Route config: { path: 'invoice/:orderId', component: InvoiceComponent }
     *   URL: /invoice/ORD-M1ABCD
     *   params['orderId'] → 'ORD-M1ABCD'
     *
     * If we needed to react to param changes WITHOUT component recreation,
     * we'd use route.paramMap.subscribe() (Observable) instead of snapshot.
     */
    const orderId = this.route.snapshot.params['orderId'];
    if (orderId) {
      // Synchronous lookup — data is in memory (BehaviorSubject.getValue())
      const found = this.orderHistoryService.getOrderById(orderId);
      if (found) {
        this.order = found;
      } else {
        // Order not found → redirect to order history page
        this.router.navigate(
          this.merchantSlug ? ['/m', this.merchantSlug, 'orders'] : ['/']
        );
      }
    }
  }

  /** Triggers the browser's native print dialog for the invoice page. */
  printInvoice(): void {
    window.print();  // Opens the print dialog. CSS @media print hides nav/buttons.
  }

  /**
   * trackBy for *ngFor on line items.
   * Uses index because CartItem doesn't have a unique ID.
   * In production, items should have a unique identifier.
   */
  trackByIndex(index: number): number {
    return index;
  }
}
