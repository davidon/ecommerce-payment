/**
 * ═══════════════════════════════════════════════════════════════════
 * Auth Guard — Protects routes that require authentication
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q125: CanActivate Guard ───
 *
 *   CONCEPT:
 *     CanActivate is a ROUTE GUARD INTERFACE. The Angular Router calls
 *     canActivate() BEFORE it activates (loads) a route. The guard decides
 *     whether navigation should proceed.
 *
 *   RETURN VALUES:
 *     true      → Allow navigation — the route loads normally.
 *     false     → Block navigation — the router does nothing (stays on current page).
 *     UrlTree   → Redirect — the router navigates to the UrlTree instead.
 *                 Preferred over returning false because it shows a meaningful
 *                 page (like /login) instead of silently blocking.
 *
 *   LIFECYCLE in the Router:
 *     1. User clicks a routerLink or calls router.navigate(['/shop'])
 *     2. Router finds the matching Route config: { path: 'shop', canActivate: [AuthGuard] }
 *     3. Router instantiates AuthGuard (or uses existing singleton) and calls canActivate()
 *     4. If canActivate() returns true → route loads, component renders
 *     5. If canActivate() returns UrlTree → router redirects to that URL
 *
 *   MULTIPLE GUARDS:
 *     A route can have multiple guards: canActivate: [AuthGuard, AdminGuard]
 *     ALL guards must return true for the route to activate. If any guard
 *     returns false or a UrlTree, navigation is cancelled/redirected.
 *
 *   CanActivate vs CanActivateChild:
 *     CanActivate      — guards the route ITSELF
 *     CanActivateChild — guards ALL CHILD routes of this route
 *     Example: An admin section with many child routes — put CanActivateChild
 *     on the parent instead of CanActivate on every child
 *
 *   WITHOUT CanActivate:
 *     If we didn't use a guard, any user could type /orders in the address bar
 *     and see the order history page even without logging in. The guard ensures
 *     unauthenticated users are always redirected to /login.
 *
 * ─── Q129: @Optional / @Self / @SkipSelf / @Host (DI decorators) ───
 *
 *   CONCEPT:
 *     These decorators modify HOW Angular's DI system searches for a provider:
 *
 *     @Optional() — If the provider is NOT found, inject `null` instead of
 *                    throwing an error. Useful for optional dependencies.
 *                    Without it: missing provider → "No provider for X" error.
 *
 *     @Self()     — Only look in THIS component's own injector, not parent
 *                    injectors. If not found here → error.
 *                    Use case: ensuring a directive uses the component's own
 *                    service instance, not a parent's.
 *
 *     @SkipSelf() — Skip THIS component's injector, look ONLY in parent
 *                    injectors. Opposite of @Self().
 *                    Use case: a child component that needs the PARENT's
 *                    service instance (e.g., nested forms).
 *
 *     @Host()     — Look only in this component's injector AND the host
 *                    component's injector (for directives on host elements).
 *
 *   HERE: This guard uses standard DI — AuthService and Router are both
 *   provided at root level, so no special decorators are needed. But if we
 *   had an optional logger: constructor(@Optional() private logger: LogService)
 *
 * ─── Q142: Route Data ───
 *
 *   CONCEPT:
 *     Each route config can include a `data` property — a static object that
 *     Angular attaches to the ActivatedRouteSnapshot. Guards and components
 *     can read it via `route.data['key']`.
 *
 *   HERE: We read `route.data['role']` for role-based access control.
 *   A route like { path: 'admin', data: { role: 'admin' } } would restrict
 *   access to users whose User.role === 'admin'.
 *
 *   vs. Route Params (:orderId):
 *     data    — static, defined at config time, same for every visit
 *     params  — dynamic, extracted from the URL path at runtime
 *     queryParams — dynamic, from URL query string (?foo=bar)
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import {
  CanActivate, ActivatedRouteSnapshot,
  RouterStateSnapshot, Router, UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MerchantService } from '../services/merchant.service';

/**
 * @Injectable({ providedIn: 'root' }):
 *   The guard is a singleton. Angular reuses the same instance for every
 *   route check — it's not re-created on each navigation.
 */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  /**
   * Constructor DI:
   *   authService — read current auth state (Q125)
   *   router      — create UrlTree redirects
   */
  constructor(
    private authService: AuthService,
    private merchantService: MerchantService,
    private router: Router,
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean | UrlTree {
    // Determine the merchant slug from the route params (works for /m/:merchantSlug/... routes)
    const merchantSlug = route.paramMap.get('merchantSlug')
      ?? route.parent?.paramMap.get('merchantSlug')
      ?? this.merchantService.getActiveSlug();

    if (!this.authService.isLoggedIn()) {
      // Redirect to merchant-specific login with returnUrl
      const loginPath = merchantSlug ? ['/m', merchantSlug, 'login'] : ['/'];
      return this.router.createUrlTree(loginPath, {
        queryParams: { returnUrl: state.url },
      });
    }

    // Role-based access check
    const requiredRole = route.data['role'] as string | undefined;
    if (requiredRole) {
      const user = this.authService.getUser();
      if (user?.role !== requiredRole) {
        const shopPath = merchantSlug ? ['/m', merchantSlug, 'shop'] : ['/'];
        return this.router.createUrlTree(shopPath);
      }
    }

    return true;
  }
}
