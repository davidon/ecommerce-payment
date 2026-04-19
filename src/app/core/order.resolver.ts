/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Order Resolver — Pre-fetch order data before the invoice route activates
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Resolves an Order object before InvoiceComponent is created.
 *   If the order ID doesn't exist, redirects to /orders instead of
 *   showing an empty invoice page.
 *
 * Angular Concepts Demonstrated:
 *   - Q67 (Route Resolver / ResolveFn):
 *       Angular calls the resolver BEFORE it instantiates the route component.
 *       The component reads resolved data from ActivatedRoute.snapshot.data['order']
 *       instead of fetching it in ngOnInit. This gives the component a fully
 *       loaded model on first render with no "loading..." flicker.
 *
 *       resolve() life cycle:
 *         1. User navigates to /invoice/ORD-ABC
 *         2. AuthGuard runs (canActivate)
 *         3. OrderResolver.resolve() is called — returns Observable<Order | null>
 *         4. Angular waits for the Observable to complete
 *         5. InvoiceComponent renders with snapshot.data['order'] already set
 *
 *       ResolveFn<T> is the modern functional style (Angular 14+).
 *       Class-based Resolve<T> interface is the older pattern — both work.
 *
 *   - Q62 / Q65 (ActivatedRouteSnapshot): reads `:orderId` route param.
 *
 *   - Q57 (catchError): redirects to /orders if the order is not found,
 *       instead of letting the component crash.
 *
 * Registration in app-routing.module.ts:
 *   { path: 'invoice/:orderId', resolve: { order: orderResolver }, ... }
 *
 * Component reads it:
 *   this.route.snapshot.data['order'] as Order | null
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { OrderHistoryService, Order } from '../services/order-history.service';

export const orderResolver: ResolveFn<Order | null> = (
  route: ActivatedRouteSnapshot,
): Observable<Order | null> => {
  const orderService = inject(OrderHistoryService);
  const router = inject(Router);

  const ordersPath = ['/orders'];

  const orderId = route.paramMap.get('orderId');

  if (!orderId) {
    router.navigate(ordersPath);
    return of(null);
  }

  return of(orderService.getOrderById(orderId) ?? null).pipe(
    map((order) => {
      if (!order) {
        router.navigate(ordersPath);
      }
      return order;
    }),
    catchError(() => {
      router.navigate(ordersPath);
      return of(null);
    }),
  );
};
