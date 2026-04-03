import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MerchantService } from '../services/merchant.service';

/**
 * Merchant Guard — verifies the logged-in user is the OWNER of the current merchant.
 * Used on /m/:merchantSlug/manage/... routes.
 *
 * Allows access if:
 *   - User is logged in
 *   - User has role 'merchant'
 *   - User's merchantSlug matches the :merchantSlug in the URL
 *
 * Also allows admin users (role 'admin') to access any merchant portal.
 */
@Injectable({ providedIn: 'root' })
export class MerchantGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private merchantService: MerchantService,
    private router: Router,
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const user = this.authService.getUser();

    if (!user) {
      const slug = route.paramMap.get('merchantSlug')
        ?? route.parent?.paramMap.get('merchantSlug') ?? '';
      return this.router.createUrlTree(['/m', slug, 'login']);
    }

    // Admin can access any merchant portal
    if (user.role === 'admin') {
      return true;
    }

    // Merchant owner can only access their own portal
    if (user.role === 'merchant') {
      const routeSlug = route.paramMap.get('merchantSlug')
        ?? route.parent?.paramMap.get('merchantSlug') ?? '';
      if (user.merchantSlug === routeSlug) {
        return true;
      }
      // Wrong merchant — redirect to their own portal
      return this.router.createUrlTree(['/m', user.merchantSlug!, 'manage']);
    }

    // Customers cannot access merchant portal
    const slug = route.paramMap.get('merchantSlug')
      ?? route.parent?.paramMap.get('merchantSlug') ?? '';
    return this.router.createUrlTree(['/m', slug, 'shop']);
  }
}
