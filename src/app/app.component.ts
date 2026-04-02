/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App Component — Application Shell with Router
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Root component that renders <app-navigation> + <router-outlet>.
 *   The Angular Router now handles page switching instead of *ngIf steps.
 *
 * --- Q141: Angular Router & <router-outlet> ---
 * CONCEPT:
 *   <router-outlet> is an Angular directive that acts as a placeholder.
 *   When the URL changes, Angular looks up the matching route in the Routes
 *   array and renders the associated component INSIDE <router-outlet>.
 *
 * COMPARISON - Router vs manual *ngIf switching:
 *   Router approach:
 *     <router-outlet></router-outlet>
 *     -> URL reflects state (/shop, /orders, /invoice/abc)
 *     -> Browser back/forward works
 *     -> Pages are bookmarkable and shareable
 *     -> Route guards protect navigation
 *
 *   Manual *ngIf approach (what we used for shop steps):
 *     <app-cart *ngIf="step === 'cart'"></app-cart>
 *     -> URL stays the same regardless of state
 *     -> Browser back button leaves the app entirely
 *     -> No deep linking possible
 *     -> No guards - must check manually
 *
 * HERE: AppComponent is a thin shell with <app-navigation> and <router-outlet>.
 *       The router swaps page content inside <router-outlet> while the navigation
 *       bar stays fixed on screen.
 *
 * --- Q143: Route Transition Animations ---
 * CONCEPT:
 *   Angular Animations can be triggered by route changes. The flow:
 *     1. Define animation in a separate file (route-animations.ts)
 *     2. Attach the animation trigger to a host element: [@routeAnimation]
 *     3. Each route defines `data: { animation: 'name' }` in the routing module
 *     4. getRouteAnimationData() reads the route data and returns the animation name
 *     5. When the name changes (route changes), Angular runs the transition animation
 *
 * 3 REQUIREMENTS for route animations to work:
 *   1. BrowserAnimationsModule imported in AppModule
 *   2. `animations: [routeAnimations]` in @Component metadata
 *   3. `[@routeAnimation]` bound to a wrapper element in the template
 *
 * WITH route animations:
 *   Pages fade in/out (or slide, etc.) when navigating between routes
 * WITHOUT route animations:
 *   Pages swap instantly with no visual transition (abrupt)
 *
 * --- Q100: standalone: false ---
 * CONCEPT:
 *   `standalone: false` means this component belongs to an NgModule.
 *   It must be listed in a module's `declarations` array (AppModule).
 *   It cannot be imported directly by other components.
 *
 * COMPARISON - standalone vs NgModule:
 *   standalone: true  -> Component manages its own imports, no module needed
 *   standalone: false -> Component belongs to a module, module manages dependencies
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Component, OnInit, ViewContainerRef } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { routeAnimations } from './core/route-animations';
import { ToastService } from './services/toast.service';

@Component({
  // Q1: selector tells Angular to render this component wherever <app-root> appears.
  // index.html contains <app-root></app-root> - this is where the entire app lives.
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],

  // Q100: This component belongs to AppModule (declared in AppModule.declarations).
  // standalone: false means it cannot be imported directly by other components.
  standalone: false,

  // Q143: Attach the route animation trigger definition to this component.
  // `routeAnimations` is an Angular trigger() definition from route-animations.ts.
  // It defines what happens on route transitions (fade, slide, etc.).
  // Without this line, [@routeAnimation] in the template would have no effect.
  animations: [routeAnimations],
})
export class AppComponent {
  title = 'credit-card-payment-app';

  /**
   * Q8 (dynamic component — register ViewContainerRef for ToastService):
   * ToastService.createComponent(ToastComponent) needs a ViewContainerRef anchor
   * to insert toast elements into the DOM. We provide the app root container here
   * so toasts always appear above all routed page content.
   *
   * AppComponent is the right place because:
   *   - It's above <router-outlet>, so toasts persist across navigation
   *   - Its ViewContainerRef is at the document root level
   */
  constructor(
    private viewContainerRef: ViewContainerRef,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    // Q8: register this component's ViewContainerRef so ToastService
    // can call createComponent(ToastComponent) into the app root
    this.toastService.setContainer(this.viewContainerRef);
  }

  /**
   * Q143 (Route Animations) - Extract the animation key from the active route.
   *
   * How it works:
   *   1. In the template: [@routeAnimation]="getRouteAnimationData(routeOutlet)"
   *   2. `routeOutlet` is the <router-outlet> template reference variable
   *   3. This method reads `outlet.activatedRouteData['animation']` which comes
   *      from the route config: { path: 'shop', data: { animation: 'shop' } }
   *   4. When this value changes (route changes), Angular triggers the transition
   *
   * Why we need a method instead of inline expression:
   *   The expression `outlet?.activatedRouteData?.['animation']` is less readable.
   *   A method makes the intent clear and handles null checks cleanly.
   *
   * @param outlet - The RouterOutlet directive from <router-outlet #routeOutlet="outlet">
   * @returns The animation name string (e.g., 'login', 'shop', 'orders') or undefined
   */
  getRouteAnimationData(outlet: RouterOutlet) {
    return outlet && outlet.activatedRouteData && outlet.activatedRouteData['animation'];
  }
}
