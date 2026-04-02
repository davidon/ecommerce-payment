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

import { Component, OnInit, OnDestroy, ViewContainerRef } from '@angular/core';
import { Router, RouterOutlet, NavigationStart, NavigationEnd, NavigationCancel, NavigationError, ActivatedRoute } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { takeUntil, filter, map, mergeMap } from 'rxjs/operators';
import { routeAnimations } from './core/route-animations';
import { AppBootstrapService } from './core/app-bootstrap.service';
import { LoadingService } from './services/loading.service';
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
export class AppComponent implements OnInit, OnDestroy {
  title = 'NutriVita — Cheapest Vitamins & Supplements';
  readonly bootstrapConfig$ = this.bootstrapService.config$;

  /**
   * Q70 (router.events): true while a route navigation is in flight.
   * Used in the template to show a slim top progress bar.
   *
   * router.events emits a stream of RouterEvent subclasses:
   *   NavigationStart   — navigation begins (URL clicked or router.navigate())
   *   NavigationEnd     — navigation completed and component rendered
   *   NavigationCancel  — guard returned false / UrlTree redirect
   *   NavigationError   — resolver or lazy chunk failed to load
   *
   * We filter to the four terminal/start events and toggle the flag.
   * The template shows a CSS animation bar while isNavigating is true.
   */
  isNavigating = false;

  private destroy$ = new Subject<void>();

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
    private router: Router,  // Q70: subscribe to router.events for navigation progress
    private activatedRoute: ActivatedRoute,
    private titleService: Title,
    private metaService: Meta,
    public loadingService: LoadingService,
    private bootstrapService: AppBootstrapService,
  ) {}

  ngOnInit(): void {
    // Q8: register this component's ViewContainerRef so ToastService
    // can call createComponent(ToastComponent) into the app root
    this.toastService.setContainer(this.viewContainerRef);

    /**
     * Q70 (router.events): subscribe to the Router event stream to track
     * navigation lifecycle. filter() selects only the four relevant event types.
     * takeUntil(destroy$) prevents a memory leak (AppComponent is never destroyed
     * in practice, but good hygiene).
     */
    this.router.events.pipe(
      filter(e =>
        e instanceof NavigationStart ||
        e instanceof NavigationEnd ||
        e instanceof NavigationCancel ||
        e instanceof NavigationError
      ),
      takeUntil(this.destroy$),
    ).subscribe((event) => {
      this.isNavigating = event instanceof NavigationStart;
    });

    /**
     * SEO: Dynamic <title> and <meta description> per route.
     *
     * How it works:
     *   1. On NavigationEnd, walk the activated route tree to the deepest child
     *   2. Read `data.seo.title` and `data.seo.description` from the route config
     *   3. Call Title.setTitle() and Meta.updateTag() to update the live DOM
     *
     * Why this matters for SEO:
     *   Search engine crawlers (Googlebot) and social link previews (Facebook, Slack)
     *   read <title> and <meta description> to display search result snippets.
     *   Without per-page titles, every page would show the same generic title.
     *
     * Example route config:
     *   { path: 'shop', data: { seo: { title: 'Shop...', description: '...' } } }
     */
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(() => this.activatedRoute),
      map(route => {
        while (route.firstChild) { route = route.firstChild; }
        return route;
      }),
      mergeMap(route => route.data),
      takeUntil(this.destroy$),
    ).subscribe(data => {
      const seo = data['seo'];
      if (seo?.title) {
        this.titleService.setTitle(seo.title);
      }
      if (seo?.description) {
        this.metaService.updateTag({ name: 'description', content: seo.description });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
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
