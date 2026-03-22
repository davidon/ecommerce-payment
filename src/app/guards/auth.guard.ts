/**
 * ═══════════════════════════════════════════════════════════════════
 * Auth Guard — Protects routes that require authentication
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q125 (CanActivate):  Decides if a route can be activated.
 *       Returns true, false, or a UrlTree redirect.
 * Q129 (@Optional / @Self / @SkipSelf / @Host):  Guard uses standard DI.
 * Q142 (route data):  Reads route.data['role'] for role-based access.
 */

import { Injectable } from '@angular/core';
import {
  CanActivate, ActivatedRouteSnapshot,
  RouterStateSnapshot, Router, UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean | UrlTree {
    if (!this.authService.isLoggedIn()) {
      // Redirect to login, preserving the intended URL as query param
      return this.router.createUrlTree(['/login'], {
        queryParams: { returnUrl: state.url },
      });
    }

    // Optional role check from route data
    const requiredRole = route.data['role'] as string | undefined;
    if (requiredRole) {
      const user = this.authService.getUser();
      if (user?.role !== requiredRole) {
        return this.router.createUrlTree(['/shop']);
      }
    }

    return true;
  }
}
