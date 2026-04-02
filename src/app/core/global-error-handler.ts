/**
 * ═══════════════════════════════════════════════════════════════════
 * Global Error Handler — Catches all unhandled errors app-wide
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q149: Custom ErrorHandler ───
 *
 *   CONCEPT:
 *     Angular provides a default ErrorHandler class that catches all
 *     unhandled exceptions (thrown errors, rejected Promises, uncaught
 *     Observable errors) and logs them to the console. You can OVERRIDE
 *     it by providing your own class via:
 *       { provide: ErrorHandler, useClass: GlobalErrorHandler }
 *
 *   WHAT IT CATCHES:
 *     - Uncaught exceptions in component lifecycle hooks (ngOnInit, etc.)
 *     - Errors in template expressions ({{ someMethod() }} that throws)
 *     - Unhandled Promise rejections
 *     - Observable errors without a .subscribe error handler or catchError
 *     - Errors in event handlers
 *
 *   WHAT IT DOES NOT CATCH:
 *     - Errors caught by catchError in Observable chains (those are handled)
 *     - Errors caught by try/catch (those are handled)
 *     - HTTP errors handled by interceptors (those flow through the chain)
 *
 *   DEFAULT vs CUSTOM ErrorHandler:
 *     DEFAULT (Angular's built-in):
 *       Just does console.error(error). No reporting, no user notification.
 *     CUSTOM (this class):
 *       Can send errors to a monitoring service, show a toast, or redirect.
 *
 *       Example — production error handler:
 *         handleError(error: any): void {
 *           Sentry.captureException(error);          // report to monitoring
 *           this.toastService.show('Something went wrong');  // user-friendly notification
 *           console.error('[GlobalError]', error);    // still log locally
 *         }
 *
 *   WHY USE Injector INSTEAD OF CONSTRUCTOR DI:
 *     Normal DI: constructor(private router: Router) { }
 *     Problem: ErrorHandler is created VERY EARLY in the Angular bootstrap
 *     process — before some services (like Router) are ready. Injecting
 *     Router directly in the constructor causes a CIRCULAR DEPENDENCY error.
 *
 *     Solution: Inject the Injector itself (which is always available), then
 *     use this.injector.get(Router) LAZILY inside handleError() — by that
 *     time, Router has been fully initialised.
 *
 *   REGISTRATION (in AppModule):
 *     { provide: ErrorHandler, useClass: GlobalErrorHandler }
 *     This REPLACES Angular's default ErrorHandler with ours.
 *     Unlike HTTP_INTERCEPTORS, ErrorHandler is NOT a multi-provider —
 *     there can only be ONE ErrorHandler.
 * ═══════════════════════════════════════════════════════════════════
 */

import { ErrorHandler, Injectable, Injector, isDevMode } from '@angular/core';
import { Router } from '@angular/router';

@Injectable()  // No providedIn — registered via { provide: ErrorHandler, useClass: ... } in AppModule
export class GlobalErrorHandler implements ErrorHandler {
  /**
   * Injector instead of direct DI to avoid circular dependency.
   *
   * ErrorHandler is instantiated before Router is ready.
   * this.injector.get(Router) works because we call it LAZILY inside
   * handleError(), which runs after bootstrap is complete.
   */
  constructor(private injector: Injector) {}

  /**
   * Called by Angular whenever an unhandled error occurs anywhere in the app.
   *
   * @param error — Can be:
   *   - An Error object (most common): { message, stack }
   *   - An HttpErrorResponse: { status, statusText, url }
   *   - A string (rare): thrown string literals
   *   - A Promise rejection wrapper: { rejection: originalError }
   *
   * error.rejection:
   *   When an unhandled Promise rejects, Angular wraps the original error in
   *   an object with a `rejection` property. We unwrap it with ??:
   *   error.rejection ?? error → use the original error if it exists, else use error itself.
   *
   * ?? (nullish coalescing):
   *   Returns the right side ONLY if the left side is null or undefined.
   *   Different from ||: 0 || 'fallback' → 'fallback', but 0 ?? 'fallback' → 0.
   */
  handleError(error: any): void {
    const originalError = error.rejection ?? error;  // Unwrap Promise rejection wrapper

    // SECURITY (OWASP A09 — Security Logging & Monitoring):
    // In production, log only a sanitized message — never the full stack trace
    // or error body, which may contain PII, tokens, or card data.
    //   DEV:   Full error for debugging convenience.
    //   PROD:  Sanitized message + type only. Send detailed telemetry to a
    //          server-side monitoring service (Sentry, Datadog), not console.
    if (isDevMode()) {
      console.error('[GlobalErrorHandler] Unhandled error:', originalError);
    } else {
      const safeMessage = originalError?.message || 'Unknown error';
      console.error('[GlobalErrorHandler]', safeMessage);
    }

    // PRODUCTION: Send to a monitoring service like Sentry, Datadog, or LogRocket:
    //
    // const errorService = this.injector.get(ErrorReportingService);  // Lazy DI
    // errorService.report({
    //   message: originalError.message,
    //   stack: originalError.stack,
    //   url: window.location.href,
    //   timestamp: new Date().toISOString(),
    // });
    //
    // You could also show a toast notification:
    // const toastService = this.injector.get(ToastService);
    // toastService.showError('An unexpected error occurred');
  }
}
