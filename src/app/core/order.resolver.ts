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

/**
 * Q67: ResolveFn<Order | null> — functional resolver (Angular 14+ style).
 *
 * inject() is used inside the function body instead of constructor injection
 * because ResolveFn is a plain function, not a class.
 *
 * This reads the :orderId route parameter, looks up the order in
 * OrderHistoryService, and returns the Order (or null + redirect if not found).
 */
export const orderResolver: ResolveFn<Order | null> = (
  route: ActivatedRouteSnapshot,
): Observable<Order | null> => {
  const orderService = inject(OrderHistoryService);
  const router = inject(Router);

  // Q62: read the dynamic :orderId segment from the route
  const orderId = route.paramMap.get('orderId');

  if (!orderId) {
    // No ID in the URL — redirect to order list
    router.navigate(['/orders']);
    return of(null);
  }

  // OrderHistoryService is synchronous (in-memory BehaviorSubject),
  // so we wrap in of() to satisfy the Observable<Order | null> return type.
  // In production this would be an HTTP call (Observable from HttpClient).
  return of(orderService.getOrderById(orderId) ?? null).pipe(
    map((order) => {
      if (!order) {
        // Order not found — redirect to order history
        router.navigate(['/orders']);
      }
      return order;
    }),
    // Q57 (catchError): if something throws (e.g., service not initialized),
    // recover gracefully instead of breaking the router navigation.
    catchError(() => {
      router.navigate(['/orders']);
      return of(null);
    }),
  );
};
