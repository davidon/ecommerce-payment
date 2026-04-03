/**
 * ═══════════════════════════════════════════════════════════════════
 * App Routing Module — All application routes
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q141: Angular Router & Lazy Loading ───
 * CONCEPT:
 *   The Angular Router maps URL paths to components. When the URL changes,
 *   Angular renders the matching component inside <router-outlet>.
 *
 *   Eager Loading:  All route components are loaded in the initial bundle.
 *   Lazy Loading:   Feature modules are loaded ON DEMAND when the user first
 *                   navigates to that route. This reduces initial bundle size.
 *
 * COMPARISON — Eager vs Lazy Loading:
 *   Eager:  { path: 'orders', component: OrderHistoryComponent }
 *     → OrderHistoryComponent is in the main bundle, loaded at app start
 *   Lazy:   { path: 'orders', loadChildren: () => import('./orders/orders.module').then(m => m.OrdersModule) }
 *     → OrdersModule is in a separate chunk, loaded only when user visits /orders
 *
 * WITH Angular Router:
 *   - Client-side navigation — no full page reloads
 *   - URL reflects application state (bookmarkable, shareable)
 *   - Browser back/forward buttons work as expected
 *   - Route guards can protect pages
 *
 * WITHOUT Angular Router:
 *   - Must use *ngIf to manually show/hide components (like our shop steps)
 *   - URL stays the same — can't bookmark or share deep links
 *   - Browser back button leaves the entire app instead of going to previous page
 *
 * HERE: We use EAGER loading for all routes (components imported directly).
 *       In production, OrderHistoryComponent and InvoiceComponent could be
 *       lazy-loaded modules to reduce the initial bundle.
 *
 * ─── Q125: CanActivate Route Guard ───
 * CONCEPT:
 *   CanActivate is an interface that decides whether a route can be entered.
 *   It runs BEFORE the component loads. If canActivate() returns false
 *   (or an Observable<false>), the navigation is cancelled.
 *
 * COMPARISON — With vs Without Guard:
 *   WITH:    canActivate: [AuthGuard] → User must be logged in to access /shop
 *   WITHOUT: No canActivate → Anyone can type /shop in the URL and access it
 *
 * HERE: AuthGuard protects /shop, /reviews, /orders, /invoice. If the user
 *       is not logged in, AuthGuard redirects to /login?returnUrl=<attempted-url>.
 *
 * ─── Q142: Route Parameters (:orderId) ───
 * CONCEPT:
 *   Route parameters are dynamic URL segments prefixed with `:`. They capture
 *   values from the URL and make them available to the component.
 *
 *   Types of route data:
 *     path: 'invoice/:orderId'  → Dynamic param: /invoice/abc-123 → params['orderId'] = 'abc-123'
 *     data: { animation: 'x' }  → Static data: doesn't change with URL, set at config time
 *     queryParams: ?key=val     → Optional params: /login?returnUrl=/shop
 *
 * HERE: /invoice/:orderId uses a dynamic route param. InvoiceComponent reads
 *       it via this.route.snapshot.params['orderId'] (Q142).
 *
 * ─── Q143: Route Animation Data ───
 * CONCEPT:
 *   Each route defines `data: { animation: 'name' }` — a static string that
 *   identifies the route for Angular Animations. In AppComponent, the
 *   [@routeAnimation] trigger reads this value and applies page transitions
 *   (fade in/out, slide, etc.) when navigating between routes.
 *
 * WITH data.animation:
 *   Route changes trigger smooth transition animations between pages
 * WITHOUT data.animation:
 *   Pages swap instantly with no visual transition
 * ═══════════════════════════════════════════════════════════════════
 */

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './login/login.component';
import { ShopComponent } from './shop/shop.component';
import { ProductReviewsComponent } from './reviews/product-reviews.component';
import { InvoiceComponent } from './invoice/invoice.component';
import { MerchantSelectComponent } from './merchant-select/merchant-select.component';
import { AuthGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { MerchantGuard } from './guards/merchant.guard';
import { orderResolver } from './core/order.resolver';
import { merchantResolver } from './core/merchant.resolver';

/**
 * Routes array — Multi-Merchant Architecture
 *
 * Route structure:
 *   /                           → Merchant selection page (public)
 *   /m/:merchantSlug/login      → Merchant-specific login
 *   /m/:merchantSlug/shop       → Merchant-specific shop
 *   /m/:merchantSlug/reviews    → Merchant-specific reviews
 *   /m/:merchantSlug/orders     → Merchant-specific order history
 *   /m/:merchantSlug/invoice/:orderId → Merchant-specific invoice
 *   /admin/...                  → Admin portal (lazy-loaded)
 *
 * The :merchantSlug param is resolved by merchantResolver, which
 * sets the active merchant in MerchantService before any child
 * component loads.
 */
const routes: Routes = [
  // Merchant selection — landing page (public)
  {
    path: '',
    component: MerchantSelectComponent,
    pathMatch: 'full',
    data: { animation: 'home' },
  },

  // ─── Multi-Merchant Routes: /m/:merchantSlug/... ───
  // merchantResolver runs first, validates the slug, and sets the active merchant.
  // All child routes inherit the resolved merchant data.
  {
    path: 'm/:merchantSlug',
    resolve: { merchant: merchantResolver },
    children: [
      // Merchant-specific login (public)
      {
        path: 'login',
        component: LoginComponent,
        data: { animation: 'login' },
      },

      // Merchant-specific shop (protected)
      {
        path: 'shop',
        component: ShopComponent,
        canActivate: [AuthGuard],
        data: { animation: 'shop' },
      },

      // Merchant-specific reviews (protected)
      {
        path: 'reviews',
        component: ProductReviewsComponent,
        canActivate: [AuthGuard, roleGuard],
        data: { animation: 'reviews' },
      },

      // Merchant-specific order history (lazy-loaded)
      {
        path: 'orders',
        loadChildren: () => import('./order-history/order-history.module')
          .then(m => m.OrderHistoryModule),
        canActivate: [AuthGuard],
        data: { animation: 'orders' },
      },

      // Merchant-specific invoice
      {
        path: 'invoice/:orderId',
        component: InvoiceComponent,
        canActivate: [AuthGuard],
        data: { animation: 'invoice' },
        resolve: { order: orderResolver },
      },

      // Merchant owner portal (lazy-loaded, protected by MerchantGuard)
      {
        path: 'manage',
        loadChildren: () => import('./merchant-portal/merchant-portal.module')
          .then(m => m.MerchantPortalModule),
        canActivate: [MerchantGuard],
        data: { animation: 'manage' },
      },

      // Default within merchant → login
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },

  // ─── Admin Portal (lazy-loaded) ───
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule),
    data: { animation: 'admin' },
  },

  // Wildcard → merchant selection
  { path: '**', redirectTo: '' },
];

@NgModule({
  /**
   * Q99 (forRoot vs forChild):
   *   RouterModule.forRoot(routes) — Called ONCE in the ROOT module (AppRoutingModule).
   *     Registers the Router service as a singleton and provides the routes.
   *   RouterModule.forChild(routes) — Called in FEATURE modules for additional routes.
   *     Does NOT re-register the Router service (prevents duplicate singletons).
   *
   *   If we used RouterModule.forRoot() in multiple modules, we'd get multiple
   *   Router instances — causing unpredictable navigation behavior.
   */
  imports: [RouterModule.forRoot(routes)],

  // Export RouterModule so AppModule (which imports AppRoutingModule) can use
  // <router-outlet>, routerLink, and routerLinkActive in its templates.
  exports: [RouterModule],
})
export class AppRoutingModule {}
