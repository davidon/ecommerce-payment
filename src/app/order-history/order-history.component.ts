/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Component — View past orders
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q101: ng-template + ngTemplateOutlet (Status Badge) ───
 *
 *   ng-template defines a reusable fragment that is NOT rendered by default.
 *   It only renders when stamped out via *ngTemplateOutlet with a context object.
 *
 *   Example — define once, stamp twice with different data:
 *     // Define:
 *     <ng-template #statusBadge let-status="status" let-icon="icon">
 *       <span [ngClass]="status">{{ icon }} {{ status | titlecase }}</span>
 *     </ng-template>
 *     // Stamp:
 *     <ng-container *ngTemplateOutlet="statusBadge;
 *       context: { status: order.status, icon: getStatusIcon(order.status) }">
 *     </ng-container>
 *
 *   vs. a StatusBadgeComponent: ng-template is lighter for simple display
 *   (no class, no @Input). Use a component when you need lifecycle hooks or state.
 *
 * ─── Q108: ng-container for Structural Directive Grouping ───
 *
 *   ng-container adds NO DOM element — it's purely structural.
 *   Used to nest *ngIf inside *ngIf without extra <div> wrappers:
 *
 *   Example:
 *     <ng-container *ngIf="orders$ | async as orders">
 *       <ng-container *ngIf="orders.length > 0; else noOrders">
 *         ...order cards...
 *       </ng-container>
 *     </ng-container>
 *
 * ─── Q137: OnPush Change Detection ───
 *
 *   OnPush tells Angular: "Only check this component when:"
 *     1. An @Input() reference changes (new object, not mutation)
 *     2. An event handler fires inside THIS component
 *     3. An Observable subscribed via | async emits a new value
 *     4. ChangeDetectorRef.markForCheck() is called manually
 *
 *   Works here because orders$ is subscribed via | async (trigger #3)
 *   and no mutable @Input state is involved.
 *
 * ─── Q142: routerLink Navigation ───
 *
 *   routerLink is a DIRECTIVE that turns an <a> element into an Angular
 *   Router navigation link (client-side, no page reload).
 *
 *   Example — static vs dynamic:
 *     routerLink="/shop"               // static string → /shop
 *     [routerLink]="['/invoice', id]"  // dynamic array → /invoice/ORD-123
 *
 *   routerLink vs href:
 *     routerLink — SPA navigation, no page reload, preserves state
 *     href       — full page reload, app reinitializes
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
import { MerchantService } from '../services/merchant.service';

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

  merchantSlug = '';

  constructor(
    private orderHistoryService: OrderHistoryService,
    private merchantService: MerchantService,
  ) {
    this.merchantSlug = this.merchantService.getActiveSlug();
  }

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
