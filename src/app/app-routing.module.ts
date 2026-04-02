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
import { AuthGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { orderResolver } from './core/order.resolver';

/**
 * Routes array — Each object maps a URL path to a component.
 *
 * Route object properties:
 *   path:        URL segment (e.g., 'shop' matches /shop)
 *   component:   The Angular component to render at this route
 *   canActivate: Array of guards that must return true before component loads (Q125)
 *   data:        Static data passed to the route (accessible via ActivatedRoute)
 *   redirectTo:  URL to redirect to (used with pathMatch)
 *   pathMatch:   'full' → match only when ENTIRE URL equals path
 *                'prefix' → match when URL STARTS WITH path (default)
 */
const routes: Routes = [
  // Login page — no guard needed (public page)
  {
    path: 'login',
    component: LoginComponent,
    // Q143: data.animation tells [@routeAnimation] trigger which animation to play
    data: {
      animation: 'login',
      seo: {
        title: 'Sign In — NutriVita Vitamins & Supplements',
        description: 'Log in to your NutriVita account to buy cheap vitamins, supplements and OTC health products online.',
      },
    },
  },

  // Shop page — protected by AuthGuard (Q125)
  {
    path: 'shop',
    component: ShopComponent,
    // Q125: canActivate runs AuthGuard.canActivate() BEFORE loading ShopComponent.
    // If user is not logged in, AuthGuard returns UrlTree redirect to /login.
    canActivate: [AuthGuard],
    data: {
      animation: 'shop',
      seo: {
        title: 'Shop Cheap Vitamins & Supplements — NutriVita',
        description: 'Browse our discount catalogue of vitamins, nutrition supplements, and OTC health products. Vitamin D3, Omega-3, Multivitamins, Probiotics and more at the lowest prices.',
      },
    },
  },

  // Reviews page — protected by both class-based AuthGuard AND functional roleGuard.
  // Q125/Q150: Demonstrates mixing class-based + functional guards on the same route.
  // AuthGuard (class): checks login state via constructor DI.
  // roleGuard (function): uses inject() for DI — no class needed.
  // Both must return true for the route to activate.
  // Note: roleGuard also performs auth check, but AuthGuard is kept for demonstration.
  {
    path: 'reviews',
    component: ProductReviewsComponent,
    canActivate: [AuthGuard, roleGuard],
    data: {
      animation: 'reviews',
      seo: {
        title: 'Customer Reviews — Vitamins & Supplements — NutriVita',
        description: 'Read honest customer reviews on NutriVita vitamins, supplements and OTC health products. Share your experience.',
      },
    },
  },

  // Order history — LAZY LOADED (Q64/Q86)
  // loadChildren tells Angular: "Don't load OrderHistoryModule in the main bundle.
  // Instead, create a separate chunk and load it only when the user navigates to /orders."
  // This reduces the initial bundle size — users who never visit /orders never download this code.
  //
  // Q64 dynamic import syntax:
  //   () => import('./path/to/module') returns a Promise<Module>
  //   .then(m => m.OrderHistoryModule) extracts the module class from the chunk
  //
  // vs. Eager loading (what we had before):
  //   { path: 'orders', component: OrderHistoryComponent }
  //   → OrderHistoryComponent is in the initial bundle, loaded at startup
  {
    path: 'orders',
    loadChildren: () => import('./order-history/order-history.module')
      .then(m => m.OrderHistoryModule),
    canActivate: [AuthGuard],
    data: {
      animation: 'orders',
      seo: {
        title: 'Order History — NutriVita',
        description: 'View your NutriVita order history. Track purchases of vitamins, supplements and OTC products.',
      },
    },
  },

  // Invoice for a specific order — protected, with route parameter
  {
    // Q142: `:orderId` is a dynamic route parameter.
    // URL /invoice/abc-123 → route.snapshot.params['orderId'] === 'abc-123'
    // The colon `:` tells Angular this segment is a variable, not a literal path.
    path: 'invoice/:orderId',
    component: InvoiceComponent,
    canActivate: [AuthGuard],
    data: {
      animation: 'invoice',
      seo: {
        title: 'Invoice — NutriVita Order',
        description: 'View and print your NutriVita order invoice.',
      },
    },
    // Q67: resolve fetches order data BEFORE InvoiceComponent renders.
    // InvoiceComponent reads the order from route.snapshot.data['order'].
    resolve: { order: orderResolver },
  },

  // Default redirect — empty path '' redirects to /login.
  // pathMatch: 'full' means the ENTIRE URL must be '' (empty) for this to match.
  // Without 'full', it would match EVERY URL since every URL starts with ''.
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // Wildcard route — catches any unmatched URL and redirects to /login.
  // '**' matches everything. This MUST be last because Angular checks routes
  // in order — if this were first, it would match before any other route.
  { path: '**', redirectTo: 'login' },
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
