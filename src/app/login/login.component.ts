/**
 * ═══════════════════════════════════════════════════════════════════
 * Login Component — User authentication page
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q41: Reactive Forms ───
 *
 *   CONCEPT:
 *     Angular has TWO form approaches:
 *       Template-driven — logic in the template (ngModel, #ref="ngModel")
 *       Reactive         — logic in the TypeScript class (FormGroup, FormControl)
 *
 *   Reactive Forms advantages:
 *     - Form structure defined in code, not scattered across template
 *     - Easier to test (no DOM needed — just check formGroup.value)
 *     - Better for dynamic forms (add/remove fields programmatically)
 *     - Synchronous access to values (formGroup.value always available)
 *     - Built-in validators compose with custom validators
 *
 *   FormBuilder.group():
 *     Shorthand for creating a FormGroup with child FormControls.
 *     fb.group({ name: ['initial', [validators]] })
 *     Equivalent to: new FormGroup({ name: new FormControl('initial', [validators]) })
 *
 * ─── Q47: dirty/touched/pristine/untouched ───
 *
 *   CONCEPT:
 *     Angular tracks form control interaction states:
 *       pristine  — user has NOT changed the value (initial state)
 *       dirty     — user HAS changed the value
 *       untouched — user has NOT focused and left (blurred) the field
 *       touched   — user HAS focused and left the field (blur event)
 *
 *   WHY IT MATTERS:
 *     Show validation errors only AFTER the user interacts:
 *       *ngIf="control.hasError('required') && control.touched"
 *     Without this, errors show immediately on page load before the user
 *     types anything — bad UX.
 *
 *   markAllAsTouched():
 *     When the user clicks Submit without interacting with fields,
 *     no fields are touched → no errors show. markAllAsTouched() forces
 *     all fields to `touched` state, triggering all validation messages.
 *
 * ─── Q142: Route Query Parameters ───
 *
 *   CONCEPT:
 *     Query params are key-value pairs in the URL after ?:
 *       /login?returnUrl=%2Forders
 *     Read via ActivatedRoute:
 *       this.route.snapshot.queryParams['returnUrl']  → '/orders'
 *
 *   snapshot vs paramMap (Observable):
 *     snapshot    — one-time read at component creation (synchronous)
 *     queryParamMap (Observable) — stream of changes (async, for reactive)
 *     We use snapshot because login only needs the returnUrl once.
 *
 *   HOW returnUrl WORKS IN THIS APP:
 *     1. User tries to visit /orders (not logged in)
 *     2. AuthGuard (Q125) blocks and redirects to /login?returnUrl=/orders
 *     3. LoginComponent reads returnUrl from query params
 *     4. After successful login, navigates to /orders (not just /shop)
 *     5. User sees the page they originally wanted!
 *
 * ─── Q110: Renderer2 (concept) ───
 *
 *   CONCEPT:
 *     Renderer2 is Angular's abstraction for DOM manipulation:
 *       this.renderer.setStyle(el, 'color', 'red');
 *       this.renderer.addClass(el, 'active');
 *
 *   vs. Direct DOM access (document.getElementById, nativeElement):
 *     Renderer2     — works in ALL environments (browser, SSR, web worker)
 *     Direct DOM    — only works in browser; breaks in SSR
 *
 *   HERE: Not used directly, but LoginComponent COULD use Renderer2
 *   to focus the username input on page load:
 *     @ViewChild('usernameInput') input: ElementRef;
 *     this.renderer.selectRootElement(this.input.nativeElement).focus();
 *
 * ─── Q150: inject() function (concept) ───
 *
 *   CONCEPT:
 *     Angular 14+ introduced the inject() function as an alternative
 *     to constructor-based DI:
 *
 *     CONSTRUCTOR DI (traditional):
 *       constructor(private fb: FormBuilder, private router: Router) {}
 *
 *     inject() FUNCTION (modern):
 *       private fb = inject(FormBuilder);
 *       private router = inject(Router);
 *
 *   COMPARISON:
 *     Constructor DI — works everywhere, familiar pattern, required in
 *                       NgModule-based apps
 *     inject()       — works in injection context (constructor, factory,
 *                       field initializer). Shorter syntax, no constructor
 *                       boilerplate. Preferred in standalone components.
 *
 *   HERE: We use traditional constructor DI because the app is NgModule-based.
 *   Both approaches produce identical runtime behaviour.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { MerchantService } from '../services/merchant.service';
import { Merchant } from '../models/merchant.model';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: false,
})
export class LoginComponent {
  /** Q41: Reactive FormGroup — holds username and password controls. */
  loginForm: FormGroup;

  /** Error message shown on failed login attempt (cleared on next attempt). */
  errorMessage = '';

  /** Active merchant from route — determines branding and redirect target */
  merchant: Merchant | null = null;

  constructor(
    private fb: FormBuilder,       // Q41: Creates FormGroup/FormControl instances
    private authService: AuthService,
    private merchantService: MerchantService,
    private router: Router,        // Q142: Programmatic navigation
    private route: ActivatedRoute, // Q142: Access route query params
  ) {
    // Read the active merchant set by merchantResolver
    this.merchant = this.merchantService.getActiveMerchant();

    // If already logged in, skip login page → redirect based on role
    if (this.authService.isLoggedIn() && this.merchant) {
      const user = this.authService.getUser();
      if (user?.role === 'merchant' && user.merchantSlug === this.merchant.slug) {
        this.router.navigate(['/m', this.merchant.slug, 'manage']);
      } else if (user?.role === 'admin') {
        this.router.navigate(['/admin', 'dashboard']);
      } else {
        this.router.navigate(['/m', this.merchant.slug, 'shop']);
      }
    }

    /**
     * Q41: fb.group() — create a FormGroup with two controls.
     *
     * Syntax: { controlName: [initialValue, [validators]] }
     *   '' = empty initial value
     *   Validators.required — field cannot be empty
     *   Validators.minLength(2) — must be at least 2 characters
     *
     * The form is valid when ALL controls pass ALL validators.
     * loginForm.invalid flips to true if ANY validator fails.
     */
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(2)]],
      // SECURITY: Minimum 8 characters with complexity pattern (OWASP A07).
      // Pattern requires: at least 1 uppercase, 1 lowercase, 1 digit, 1 special char.
      // In production, also check against breached-password lists server-side.
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).+$/),
      ]],
    });
  }

  /**
   * Handle login form submission.
   *
   * 1. If form is invalid → markAllAsTouched() to show all errors (Q47)
   * 2. If auth succeeds → navigate to returnUrl (Q142) or /shop
   * 3. If auth fails → show error message
   */
  onLogin(): void {
    if (this.loginForm.invalid) {
      // Q47: Force all controls to "touched" state.
      // Without this, a user who clicks Submit without typing anything
      // would see no error messages (controls are still untouched).
      this.loginForm.markAllAsTouched();
      return;
    }

    // Destructuring: extract username and password from form values
    const { username, password } = this.loginForm.value;
    const success = this.authService.login(username, password);

    if (success) {
      // Q142 (queryParams): Read returnUrl set by AuthGuard's redirect.
      const slug = this.merchant?.slug ?? '';
      const user = this.authService.getUser();

      // Role-aware default redirect:
      //   merchant owner → /m/:slug/manage (their own portal)
      //   admin → /admin/dashboard
      //   customer → /m/:slug/shop
      let defaultUrl = slug ? `/m/${slug}/shop` : '/';
      if (user?.role === 'merchant' && user.merchantSlug) {
        defaultUrl = `/m/${user.merchantSlug}/manage`;
      } else if (user?.role === 'admin') {
        defaultUrl = '/admin/dashboard';
      }
      const returnUrl = this.route.snapshot.queryParams['returnUrl'] || defaultUrl;

      // SECURITY (Open Redirect Prevention — OWASP A01):
      // Validate that returnUrl is a relative path within our app.
      const isSafeUrl = returnUrl.startsWith('/') && !returnUrl.startsWith('//');
      this.router.navigateByUrl(isSafeUrl ? returnUrl : defaultUrl);
    } else {
      this.errorMessage = 'Invalid username or password';
    }
  }

  /**
   * Template helper — checks if a specific control has a specific error
   * AND the user has interacted with it (touched).
   *
   * Q47: Only show errors after the user has focused and left the field.
   *   c?.hasError('required') — does this control fail the 'required' validator?
   *   c?.touched             — has the user focused and blurred this field?
   *   Both must be true for the error to show.
   *
   * The ?. (optional chaining) prevents errors if the control doesn't exist
   * (e.g., typo in the control name).
   */
  hasError(control: string, error: string): boolean {
    const c = this.loginForm.get(control);  // Get the FormControl by name
    return !!(c?.hasError(error) && c?.touched);  // !! converts to boolean
  }
}
