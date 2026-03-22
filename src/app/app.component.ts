/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App Component — Application Shell with Router
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Root component that renders <app-navigation> + <router-outlet>.
 *   The Angular Router now handles page switching instead of *ngIf steps.
 *
 * Angular Concepts Demonstrated:
 *   - Q141 (Router):       <router-outlet> renders the active route's component.
 *   - Q143 (Animations):   Route transition animations via @routeAnimation trigger.
 *   - Q1  (Component):     selector 'app-root', external template/styles.
 *   - Q100 (standalone):   false — NgModule-based component.
 *
 * Architecture:
 *   Routes defined in AppRoutingModule:
 *     /login        → LoginComponent
 *     /shop         → ShopComponent (5-step checkout flow)
 *     /reviews      → ProductReviewsComponent
 *     /orders       → OrderHistoryComponent
 *     /invoice/:id  → InvoiceComponent
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { routeAnimations } from './core/route-animations';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false,
  animations: [routeAnimations],  // Q143: Attach route transition animation trigger
})
export class AppComponent {
  title = 'credit-card-payment-app';

  /**
   * Q143 (Route Animations):
   * Reads the route's data.animation value to drive the [@routeAnimation] trigger.
   * Each route defines data: { animation: 'LoginPage' } etc. in AppRoutingModule.
   */
  getRouteAnimationData(outlet: RouterOutlet) {
    return outlet && outlet.activatedRouteData && outlet.activatedRouteData['animation'];
  }
}
