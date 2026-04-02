/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Component — View past orders
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q101: ng-template + ngTemplateOutlet (Status Badge) ───
 *
 *   CONCEPT:
 *     See product-reviews.component.ts for full ng-template explanation.
 *     Here, the #statusBadge ng-template is a reusable badge that displays
 *     an order status icon + label with dynamic CSS class.
 *
 *   vs. Creating a StatusBadgeComponent:
 *     For a simple badge (just an icon + text + CSS class), ng-template is
 *     lighter — no separate component class, no @Input declarations.
 *     If the badge needed complex logic (click handlers, state), a component
 *     would be more appropriate.
 *
 * ─── Q108: ng-container for Structural Directive Grouping ───
 *
 *   CONCEPT:
 *     ng-container adds NO DOM element — it's purely structural.
 *     Used here to nest *ngIf inside *ngIf without extra <div> wrappers:
 *       <ng-container *ngIf="orders$ | async as orders">
 *         <ng-container *ngIf="orders.length > 0; else noOrders">
 *     Without ng-container, we'd need two nested <div> elements that
 *     would break the intended CSS layout.
 *
 * ─── Q137: OnPush Change Detection ───
 *
 *   CONCEPT:
 *     See product-reviews.component.ts for full OnPush explanation.
 *     Works here because orders$ is subscribed via | async (trigger #3)
 *     and no mutable @Input state is involved.
 *
 * ─── Q142: routerLink Navigation ───
 *
 *   CONCEPT:
 *     routerLink is a DIRECTIVE (not a component) that turns an <a> element
 *     into an Angular Router navigation link.
 *
 *   Static vs Dynamic routerLink:
 *     routerLink="/shop"               — static string, navigates to /shop
 *     [routerLink]="['/invoice', id]"  — dynamic array, navigates to /invoice/ORD-123
 *     The array syntax builds the URL from segments: '/invoice' + '/' + id
 *
 *   routerLink vs href:
 *     routerLink — client-side navigation (SPA, no page reload, preserves state)
 *     href       — full page reload (browser navigates, app reinitializes)
 *
 * Other Q-topics:
 *   Q135 (timeAgo pipe):    {{ order.date | timeAgo }} in template
 *   Q136 (currencyFormat):  {{ order.total | currencyFormat }} in template
 *   Q116 (takeUntil):       Not needed here (| async handles cleanup)
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Observable, BehaviorSubject, combineLatest, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { OrderHistoryService, Order, RevenueStats } from '../services/order-history.service';

@Component({
  selector: 'app-order-history',
  templateUrl: './order-history.component.html',
  styleUrls: ['./order-history.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Q137: Only re-render when orders$ emits
})
export class OrderHistoryComponent {
  /**
   * Observable of all orders — subscribed via | async in template.
   * Assigned at field initializer (not ngOnInit) because the service
   * is available at construction time and orders$ is a BehaviorSubject
   * that always has a value.
   */
  orders$: Observable<Order[]> = this.orderHistoryService.orders$;

  /** Q111: switchMap demo stream for search UI updates. */
  private searchTerm$ = new BehaviorSubject<string>('');

  /** Q112: combineLatest merges orders + search term into filtered stream. */
  filteredOrders$: Observable<Order[]> = combineLatest([
    this.orders$,
    this.searchTerm$.pipe(debounceTime(200), distinctUntilChanged()),
  ]).pipe(
    map(([orders, term]) => {
      const q = term.trim().toLowerCase();
      if (!q) {
        return orders;
      }
      return orders.filter((o) =>
        o.id.toLowerCase().includes(q)
        || o.paymentData.cardType.toLowerCase().includes(q)
      );
    }),
  );

  /** Q120/Q118: running stats accumulated via scan + shareReplay in service. */
  revenueStats$: Observable<RevenueStats> = this.orderHistoryService.revenueStats$;

  readonly searchState$ = this.searchTerm$.pipe(
    debounceTime(150),
    distinctUntilChanged(),
    switchMap((term) => of(term.trim().length > 0 ? 'filtered' : 'all')),
  );

  constructor(private orderHistoryService: OrderHistoryService) {}

  setSearchTerm(value: string): void {
    this.searchTerm$.next(value);
  }

  /**
   * Q15 (trackBy): Returns order.id (string) so *ngFor can reuse DOM elements
   * when the orders array reference changes. Without trackBy, Angular would
   * destroy and recreate ALL order card elements on every change.
   */
  trackByOrderId(index: number, order: Order): string {
    return order.id;
  }

  /** Maps order status to an emoji icon for display in the status badge template. */
  getStatusIcon(status: string): string {
    switch (status) {
      case 'confirmed': return '✅';
      case 'shipped': return '🚚';
      case 'delivered': return '📦';
      default: return '📋';
    }
  }
}
