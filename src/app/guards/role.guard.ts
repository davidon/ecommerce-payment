/**
 * ═══════════════════════════════════════════════════════════════════
 * Role Guard — Functional guard using inject() (Q150)
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q150: inject() Function (Modern DI) ───
 * CONCEPT:
 *   Angular 14+ introduced the `inject()` function as an alternative to
 *   constructor-based dependency injection. It retrieves a dependency
 *   from the current injection context WITHOUT needing a constructor.
 *
 *   inject() can be called in:
 *     - Field initializers of @Injectable, @Component, @Directive, @Pipe
 *     - Factory functions (useFactory providers)
 *     - Route guard functions (CanActivateFn)
 *     - Route resolver functions (ResolveFn)
 *
 *   inject() vs constructor DI:
 *     CONSTRUCTOR DI:
 *       @Injectable()
 *       class AuthGuard {
 *         constructor(private authService: AuthService, private router: Router) {}
 *       }
 *       → Requires a class + @Injectable decorator
 *       → More boilerplate for simple guards/resolvers
 *
 *     FUNCTIONAL inject():
 *       export const authGuard: CanActivateFn = (route, state) => {
 *         const authService = inject(AuthService);
 *         const router = inject(Router);
 *         ...
 *       };
 *       → No class needed — just a function
 *       → Less boilerplate, more concise
 *       → Tree-shakable (unused guards are eliminated from bundles)
 *
 *   inject() Options (Q150):
 *     inject(SomeService)                    — Required, throws if not found
 *     inject(SomeService, { optional: true }) — Returns null if not found (like @Optional)
 *     inject(SomeService, { self: true })     — Only look in own injector (like @Self)
 *     inject(SomeService, { skipSelf: true }) — Skip own injector (like @SkipSelf)
 *     inject(SomeService, { host: true })     — Look up to host component (like @Host)
 *
 * ─── Q65: Functional Guard (CanActivateFn) ───
 * CONCEPT:
 *   Angular 14.2+ supports functional guards — plain functions that replace
 *   the class-based CanActivate interface. They receive the same arguments
 *   (ActivatedRouteSnapshot, RouterStateSnapshot) and return the same types.
 *
 *   The router knows to call it because it's typed as CanActivateFn:
 *     canActivate: [roleGuard]
 *
 *   vs. Class-based guard (AuthGuard):
 *     Class guards need @Injectable(), implement CanActivate interface,
 *     and use constructor DI. Functional guards are simpler for one-off logic.
 *
 * HERE: roleGuard checks if the user has the required role specified in
 *       route.data['role']. If not, redirects to /shop. This demonstrates
 *       inject() for retrieving AuthService and Router in a guard function.
 * ═══════════════════════════════════════════════════════════════════
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MerchantService } from '../services/merchant.service';

/**
 * Q150/Q65: Functional CanActivate guard using inject().
 *
 * Usage in route config:
 *   { path: 'admin', canActivate: [roleGuard], data: { role: 'admin' } }
 *
 * How it works:
 *   1. inject(AuthService) retrieves the singleton auth service
 *   2. inject(Router) retrieves the router for redirect creation
 *   3. Checks route.data['role'] against the user's role
 *   4. Returns true (allow) or UrlTree (redirect)
 *
 * Benefits over class-based guard:
 *   - No class boilerplate (@Injectable, implements CanActivate)
 *   - Directly tree-shakable
 *   - Composable with other functions via wrapper patterns
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const merchantService = inject(MerchantService);
  const router = inject(Router);

  const slug = route.paramMap.get('merchantSlug')
    ?? route.parent?.paramMap.get('merchantSlug')
    ?? merchantService.getActiveSlug();

  // First check authentication
  if (!authService.isLoggedIn()) {
    const loginPath = slug ? ['/m', slug, 'login'] : ['/'];
    return router.createUrlTree(loginPath, {
      queryParams: { returnUrl: state.url },
    });
  }

  // Then check role from static route data
  const requiredRole = route.data['role'] as string | undefined;
  if (requiredRole) {
    const user = authService.getUser();
    if (user?.role !== requiredRole) {
      const shopPath = slug ? ['/m', slug, 'shop'] : ['/'];
      return router.createUrlTree(shopPath);
    }
  }

  return true;
};
