/**
 * ═══════════════════════════════════════════════════════════════════
 * Auth Service — Authentication State Management
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q115: BehaviorSubject for State Management ───
 *
 *   CONCEPT:
 *     BehaviorSubject is a specialised RxJS Subject that:
 *       (a) Requires an initial value at creation time
 *       (b) Caches the latest emitted value
 *       (c) Immediately replays that cached value to every NEW subscriber
 *
 *   vs. plain Subject:
 *     Subject — no initial value, no replay. If a component subscribes
 *     AFTER a value was emitted, it gets NOTHING until the next .next() call.
 *     BehaviorSubject — always has a current value. Late subscribers
 *     immediately receive the last value.
 *
 *   vs. ReplaySubject(1):
 *     ReplaySubject(1) also replays the last value, but does NOT require
 *     an initial value. BehaviorSubject always guarantees a value via
 *     getValue() — ReplaySubject might still be empty before the first
 *     .next() call.
 *
 *   HERE:
 *     currentUserSubject starts with `null` (not logged in). When the user
 *     logs in, it emits a User object. Any component that subscribes to
 *     currentUser$ at any time immediately knows the current auth state.
 *
 *   WITHOUT BehaviorSubject:
 *     If we used a plain variable `currentUser: User | null`, components
 *     would need to poll or check it synchronously. With BehaviorSubject,
 *     components use | async pipe and automatically react when auth state
 *     changes — no polling, no manual change detection.
 *
 * ─── Q118: shareReplay ───
 *
 *   CONCEPT:
 *     shareReplay(1) multicasts an Observable and replays the last N values
 *     to late subscribers. It turns a cold Observable (creates new execution
 *     per subscriber) into a hot one (shares a single execution).
 *
 *   WHY NOT NEEDED HERE:
 *     BehaviorSubject.asObservable() is ALREADY hot and already replays
 *     the current value. Adding shareReplay(1) would be redundant.
 *     shareReplay is useful when chaining operators on a cold HTTP
 *     Observable — e.g. this.http.get(...).pipe(shareReplay(1)) to
 *     prevent duplicate HTTP calls when multiple components subscribe.
 *
 * ─── Q128: providedIn: 'root' ───
 *
 *   CONCEPT:
 *     `@Injectable({ providedIn: 'root' })` registers this service as a
 *     singleton in the ROOT injector. Angular creates exactly ONE instance
 *     for the entire application, no matter how many components inject it.
 *
 *   vs. module-level providers:
 *     If you put a service in a module's `providers: [AuthService]`, each
 *     lazy-loaded module gets a SEPARATE instance (because lazy modules
 *     create their own child injector). providedIn: 'root' guarantees a
 *     single instance regardless of module loading.
 *
 *   vs. component-level providers:
 *     If you put `providers: [AuthService]` in a @Component, each instance
 *     of that component gets its OWN AuthService instance — completely
 *     isolated. This is useful for non-shared state but wrong for auth.
 *
 *   TREE-SHAKABLE:
 *     providedIn: 'root' makes the service tree-shakable. If no component
 *     ever injects AuthService, the bundler can exclude it from production
 *     builds. Module-level providers: [] cannot be tree-shaken.
 *
 * ─── Q148: providedIn scope options ───
 *
 *   CONCEPT:
 *     providedIn accepts different values that control the injector scope:
 *       'root'       → Root injector (one instance per app — most common)
 *       'platform'   → Platform injector (shared across multiple Angular
 *                       apps on the same page — rare, micro-frontend use)
 *       'any'        → Each lazy module gets its own instance; eager modules
 *                       share one instance (useful for stateless utilities)
 *       SomeModule   → Scoped to that module's injector (deprecated pattern)
 *
 *   HERE: 'root' is correct because auth state MUST be global — all
 *   components, guards, and interceptors need the same user state.
 *
 * ─── Q125: CanActivate Guard ───
 *
 *   CanActivate is a route guard interface. The router calls canActivate()
 *   before navigating to a protected route. If it returns false or a UrlTree,
 *   navigation is blocked/redirected.
 *
 *   Example — guard usage in route config:
 *     { path: 'shop', canActivate: [AuthGuard], component: ShopComponent }
 *
 *   AuthGuard injects this service and calls isLoggedIn() to decide whether
 *   to allow route activation. If not logged in, it returns a UrlTree
 *   redirect to /login with the attempted URL as a queryParam:
 *
 *   Example — guard redirect:
 *     return this.router.createUrlTree(['/login'], {
 *       queryParams: { returnUrl: state.url }
 *     });
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * User model — represents an authenticated user.
 * In production, this would match the JWT payload or API response shape.
 *
 * 3 user roles:
 *   customer — browses and buys products from a merchant's shop
 *   merchant — owns a merchant, manages their own portal (products, orders)
 *   admin    — platform admin, manages all merchants
 */
export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'customer' | 'merchant' | 'admin';
  merchantSlug: string | null;   // For merchant role: the slug of the merchant they own
  avatar: string;
}

@Injectable({ providedIn: 'root' })    // Q128: Singleton in root injector — one instance app-wide
export class AuthService {
  /**
   * Q115: BehaviorSubject<User | null> — the single source of truth for auth state.
   *
   * Private: only this service can call .next() to change auth state.
   * Initial value: null (user starts as not logged in).
   *
   * Why BehaviorSubject instead of a plain boolean flag?
   *   - Reactive: components use `isLoggedIn$ | async` in templates and automatically
   *     update when auth state changes (e.g., after login or logout)
   *   - Synchronous access: getValue() returns current state without subscribing
   *   - Consistent: one mechanism for both sync checks (isLoggedIn()) and
   *     async template binding (currentUser$ | async)
   */
  private currentUserSubject = new BehaviorSubject<User | null>(null);

  /**
   * Public Observable view of currentUserSubject.
   *
   * WHY .asObservable()?
   *   Converts BehaviorSubject → Observable, stripping away the .next() method.
   *   External code can SUBSCRIBE but cannot EMIT values — enforcing
   *   unidirectional data flow (only AuthService controls auth state).
   *
   * WITHOUT .asObservable():
   *   If we exposed the BehaviorSubject directly, any component could call
   *   authService.currentUser$.next(fakeUser) — bypassing login validation.
   */
  readonly currentUser$ = this.currentUserSubject.asObservable();

  /**
   * Derived Observable — transforms User | null into boolean.
   *
   * map(user => !!user):
   *   - !! is the double-NOT coercion operator
   *   - null / undefined → false
   *   - any User object → true
   *
   * Used in NavigationComponent template: *ngIf="authService.isLoggedIn$ | async"
   * The nav bar only renders when this emits true.
   */
  readonly isLoggedIn$ = this.currentUser$.pipe(map(user => !!user));

  /**
   * Simulated login — in production this would call an HTTP endpoint.
   *
   * @param username - Any non-empty string (demo mode)
   * @param password - Any non-empty string (demo mode)
   * @returns true if login succeeded, false if credentials are empty
   *
   * PRODUCTION VERSION would look like:
   *   login(username, password): Observable<User> {
   *     return this.http.post<User>('/api/auth/login', { username, password }).pipe(
   *       tap(user => this.currentUserSubject.next(user)),
   *       shareReplay(1),  // Q118: cache the response
   *     );
   *   }
   */
  login(username: string, password: string): boolean {
    if (!username || !password) return false;

    const lowerName = username.toLowerCase();

    // Determine role based on username (demo mode):
    //   'admin'       → platform admin (manages all merchants)
    //   'nutrivita', 'fitfuel', 'herbalzen' → merchant owners (manage their own shop)
    //   anything else → shopping customer
    const merchantOwnerSlugs: Record<string, string> = {
      nutrivita: 'nutrivita',
      fitfuel: 'fitfuel',
      herbalzen: 'herbalzen',
    };

    let role: 'customer' | 'merchant' | 'admin' = 'customer';
    let merchantSlug: string | null = null;

    if (lowerName === 'admin') {
      role = 'admin';
    } else if (merchantOwnerSlugs[lowerName]) {
      role = 'merchant';
      merchantSlug = merchantOwnerSlugs[lowerName];
    }

    const user: User = {
      id: 1,
      username: lowerName,
      email: `${lowerName}@example.com`,
      fullName: username.charAt(0).toUpperCase() + username.slice(1) + ' Demo',
      role,
      merchantSlug,
      avatar: role === 'admin' ? '🔧' : role === 'merchant' ? '🏪' : '👤',
    };
    this.currentUserSubject.next(user);
    return true;
  }

  /**
   * Logout — emits null, which causes:
   *   - isLoggedIn$ emits false
   *   - NavigationComponent hides (its *ngIf receives false)
   *   - Any future AuthGuard check returns false → redirects to /login
   */
  logout(): void {
    this.currentUserSubject.next(null);  // All subscribers instantly see null
  }

  /**
   * Synchronous check — used by AuthGuard where Observable is inconvenient.
   *
   * BehaviorSubject.getValue() (Q115):
   *   Returns the current value WITHOUT creating a subscription.
   *   This is a synchronous "snapshot" — use it sparingly.
   *   Prefer the Observable (currentUser$ | async) in templates for reactivity.
   */
  isLoggedIn(): boolean {
    return this.currentUserSubject.getValue() !== null;
  }

  /** Synchronous snapshot of the current user — used by guards and interceptors. */
  getUser(): User | null {
    return this.currentUserSubject.getValue();
  }

  /**
   * Q123/Q124: Returns a simulated JWT token for the logged-in user.
   *
   * SECURITY WARNING: This is a DEMO token — NOT cryptographically signed.
   * In production, NEVER construct tokens client-side. The flow should be:
   *   1. Client sends credentials to POST /api/auth/login
   *   2. Server validates credentials, generates signed JWT (RS256/ES256)
   *   3. Server returns token with short expiry (15min access + refresh token)
   *   4. Client stores token in memory (NOT localStorage — XSS vulnerable)
   *   5. AuthInterceptor attaches it to requests
   *
   * Production getToken():
   *   getToken(): string | null {
   *     return this.accessToken;  // In-memory only, never localStorage
   *   }
   *
   * Returns null when not logged in — the interceptor skips the header.
   */
  getToken(): string | null {
    const user = this.currentUserSubject.getValue();
    if (!user) { return null; }
    // Simulated JWT — in production this would be a real token from the login API
    return `demo-jwt-${user.username}-${user.id}`;
  }
}
