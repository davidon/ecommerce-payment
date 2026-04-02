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
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CartService } from '../../../services/cart.service';
import { MerchantService } from '../../../services/merchant.service';

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  styleUrls: ['./navigation.component.scss'],

  // Q100: standalone: false → This component belongs to an NgModule (SharedModule).
  // It cannot be imported directly — you must import SharedModule instead.
  standalone: false,

  // Q137: OnPush → Angular skips change detection unless an @Input changes,
  // an event fires from THIS template, or an `| async` Observable emits.
  // This navigation bar only reacts to Observable emissions from authService
  // and cartService, plus the logout button click — all valid OnPush triggers.
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
  /**
   * Constructor DI — Angular injects singleton service instances.
   *
   * `public` authService / cartService → Accessible in the template.
   *   The template uses `authService.isLoggedIn$ | async` and
   *   `cartService.itemCount$ | async` to render conditionally.
   *
   * `private` router → Only used in this class (logout method), not in template.
   *   Making it private restricts template access — good practice for encapsulation.
   */
  constructor(
    public authService: AuthService,   // Q128: providedIn:'root' → singleton across app
    public cartService: CartService,   // Q128: providedIn:'root' → same cart everywhere
    public merchantService: MerchantService, // Active merchant for route building
    private router: Router,            // Angular's Router service for navigation
  ) {}

  /**
   * logout() — Sign out the user and redirect to login page.
   *
   * Two things happen:
   *   1. authService.logout() → Clears user from BehaviorSubject (Q115)
   *      → isLoggedIn$ emits false → nav bar hides (OnPush trigger 3)
   *   2. router.navigate(['/login']) → Programmatic navigation (Q142)
   *      → Unlike routerLink (declarative in template), router.navigate()
   *        is the imperative way to navigate from TypeScript code.
   *
   * Q142: router.navigate() vs routerLink:
   *   routerLink="/login"           → Declarative, used in template HTML
   *   this.router.navigate(['/login']) → Imperative, used in TypeScript logic
   *   Both produce the same client-side navigation result.
   */
  logout(): void {
    const slug = this.merchantService.getActiveSlug();
    this.authService.logout();
    if (slug) {
      this.router.navigate(['/m', slug, 'login']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
