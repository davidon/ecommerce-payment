/**
 * ═══════════════════════════════════════════════════════════════════
 * Navigation Component — App-wide header with nav links
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q142: routerLink & routerLinkActive Directives ───
 * CONCEPT:
 *   routerLink is an Angular directive that replaces <a href>. Instead of
 *   triggering a full browser page reload, routerLink performs client-side
 *   navigation — Angular swaps the component inside <router-outlet> without
 *   re-downloading the entire page.
 *
 *   routerLinkActive adds a CSS class to the element when the linked route
 *   is currently active. This enables visual "active tab" highlighting.
 *
 * COMPARISON — routerLink vs href:
 *   routerLink="/shop"  → Client-side navigation, SPA stays alive, state preserved
 *   href="/shop"        → Full page reload, Angular app re-bootstraps, state lost
 *
 * WITH routerLink:
 *   <a routerLink="/shop" routerLinkActive="active">Shop</a>
 *   → Clicking navigates instantly, "active" CSS class auto-applied on /shop
 *
 * WITHOUT routerLink (plain href):
 *   <a href="/shop">Shop</a>
 *   → Full page reload, Angular restarts from scratch, all services re-initialized
 *
 * HERE: Navigation links use routerLink for SPA navigation. routerLinkActive
 *       adds "active" class to highlight the current page's nav link.
 *
 * ─── Q137: OnPush Change Detection Strategy ───
 * CONCEPT:
 *   By default, Angular checks every component on every change detection cycle
 *   (Default strategy). OnPush tells Angular to skip this component unless:
 *     1. An @Input() reference changes (new object, not mutation)
 *     2. An event handler fires from THIS component's template
 *     3. An Observable used with `| async` emits a new value
 *     4. Manual markForCheck() / detectChanges() is called
 *
 * COMPARISON — Default vs OnPush:
 *   Default → Check on every tick (easy but expensive with many components)
 *   OnPush  → Only check when triggers 1-4 above occur (performant)
 *
 * HERE: Navigation bar uses OnPush. It updates when:
 *   - `authService.isLoggedIn$ | async` emits (trigger 3)
 *   - `cartService.itemCount$ | async` emits (trigger 3)
 *   - User clicks the logout button (trigger 2 — template event)
 *
 * ─── Q107: *appUnless Structural Directive ───
 * CONCEPT:
 *   *appUnless is a custom structural directive that does the opposite of *ngIf.
 *   It renders the element when the condition is FALSE (see template for usage).
 * HERE: Used in template to show login link when user is NOT logged in.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CartService } from '../../../services/cart.service';
import { MerchantService } from '../../../services/merchant.service';

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  styleUrls: ['./navigation.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
  /** Inline login form for the navbar */
  loginForm: FormGroup;

  /** Error message shown on failed login attempt */
  loginError = '';

  constructor(
    public authService: AuthService,
    public cartService: CartService,
    public merchantService: MerchantService,
    private router: Router,
    private fb: FormBuilder,
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(2)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  /** Handle inline login from the navbar */
  onNavLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const { username, password } = this.loginForm.value;
    const success = this.authService.login(username, password);
    if (success) {
      this.loginError = '';
      this.loginForm.reset();
      // Merchant owners → redirect to their portal
      const user = this.authService.getUser();
      if (user?.role === 'merchant' && user.merchantSlug) {
        this.router.navigate(['/m', user.merchantSlug, 'manage']);
      } else if (user?.role === 'admin') {
        this.router.navigate(['/admin', 'dashboard']);
      }
      // Customers stay on current page (the shop)
    } else {
      this.loginError = 'Invalid credentials';
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
