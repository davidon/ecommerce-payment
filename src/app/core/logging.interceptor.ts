/**
 * ═══════════════════════════════════════════════════════════════════
 * Logging Interceptor — Logs HTTP request duration
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q123: HttpInterceptor ───
 *
 *   CONCEPT:
 *     HttpInterceptor is an interface that sits between the application's
 *     HTTP calls and the network. Every HttpClient request passes through
 *     ALL registered interceptors before reaching the server, and every
 *     response passes back through them (in reverse order).
 *
 *   INTERFACE:
 *     interface HttpInterceptor {
 *       intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>>;
 *     }
 *
 *   HOW IT WORKS:
 *     1. Component calls this.http.get('/api/data')
 *     2. Angular creates an HttpRequest object
 *     3. HttpClient sends it to the FIRST interceptor's intercept()
 *     4. Interceptor can:
 *        (a) Modify the request: req.clone({ setHeaders: {...} })
 *        (b) Log, time, or cache
 *        (c) Short-circuit (return a cached Observable without calling next)
 *        (d) Pass it along: next.handle(req) or next.handle(modifiedReq)
 *     5. next.handle() passes to the NEXT interceptor (or the backend if last)
 *     6. The response Observable flows back through each interceptor
 *
 *   HttpRequest IMMUTABILITY:
 *     HttpRequest is IMMUTABLE. You cannot modify req.headers directly.
 *     You must use req.clone() which creates a new HttpRequest with changes:
 *       const authReq = req.clone({ setHeaders: { Authorization: 'Bearer ...' } });
 *     This design prevents bugs from accidental request mutation.
 *
 *   WITHOUT HttpInterceptor:
 *     You'd add headers, logging, and error handling in every single HTTP
 *     call across the entire app — massive code duplication. Interceptors
 *     centralise cross-cutting concerns in one place.
 *
 * ─── Q124: Chaining Multiple Interceptors ───
 *
 *   CONCEPT:
 *     Multiple interceptors run in a CHAIN ("pipeline"). Each interceptor
 *     decides whether to call next.handle() to pass the request to the
 *     next interceptor in the chain.
 *
 *   ORDER:
 *     Interceptors run in the ORDER they are registered in the providers
 *     array. In AppModule:
 *       { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },
 *       { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
 *     Request flow:  App → LoggingInterceptor → AuthInterceptor → Server
 *     Response flow: Server → AuthInterceptor → LoggingInterceptor → App
 *
 *   COMPARISON to Express.js middleware:
 *     Express: app.use(logger); app.use(auth); — also runs in registration order
 *     Angular: providers: [{ provide: HTTP_INTERCEPTORS, ... }, ...]
 *     The concept is the same — a chain of handlers that process request/response.
 *
 * ─── Q121: multi: true Provider ───
 *
 *   CONCEPT:
 *     `multi: true` tells Angular that HTTP_INTERCEPTORS is a MULTI-PROVIDER
 *     token — multiple services can be registered under the same token.
 *     Angular collects ALL of them into an array.
 *
 *   WITHOUT multi: true:
 *     Each new { provide: HTTP_INTERCEPTORS, useClass: ... } would REPLACE
 *     the previous one. Only the LAST interceptor would run.
 *
 *   WITH multi: true:
 *     Angular builds an array: [LoggingInterceptor, AuthInterceptor]
 *     and runs them all in sequence. This is how the chain is built.
 *
 *   Other multi-token examples:
 *     - APP_INITIALIZER — multiple startup functions
 *     - VALIDATORS — multiple form validators for a single control
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler,
  HttpEvent, HttpResponse,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, finalize } from 'rxjs/operators';

/**
 * NOT providedIn: 'root' — interceptors must be registered in AppModule's
 * providers with { provide: HTTP_INTERCEPTORS, useClass: ..., multi: true }.
 * The DI system needs to know the registration order for the chain sequence.
 * If we used providedIn: 'root', Angular couldn't determine the order.
 */
@Injectable()
export class LoggingInterceptor implements HttpInterceptor {
  /**
   * intercept() — the single method required by HttpInterceptor.
   *
   * @param req  — The outgoing HttpRequest. IMMUTABLE — use req.clone() to modify.
   *               req.method = 'GET'|'POST'|'PUT'|'DELETE' etc.
   *               req.url = the request URL
   *               req.headers = HttpHeaders object
   *               req.body = request body (null for GET)
   *
   * @param next — The next handler in the chain. Calling next.handle(req)
   *               passes the request to the next interceptor (or the HTTP
   *               backend if this is the last interceptor).
   *
   * @returns Observable<HttpEvent<any>> — the response stream that flows
   *          back through all interceptors to the calling component.
   */
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const started = Date.now();  // Capture start time for elapsed calculation

    return next.handle(req).pipe(
      /**
       * tap() — "side effect" operator. Does NOT modify the stream — it just
       * peeks at each event flowing through for logging purposes.
       *
       * tap vs map:
       *   tap(fn)  — calls fn for side effects (logging), returns the value UNCHANGED
       *   map(fn)  — transforms the value and returns the NEW value
       *
       * tap({ next, error }):
       *   next  — called for each successful event (including progress events)
       *   error — called if the request errors out
       */
      tap({
        next: (event) => {
          // HttpResponse is the FINAL success event (there may be progress events before it)
          if (event instanceof HttpResponse) {
            // SECURITY: Log only method + sanitized path (strip query params to avoid
            // leaking tokens, user IDs, or sensitive data in URLs).
            const safePath = req.url.split('?')[0];
            console.log(`[HTTP] ${req.method} ${safePath} → ${event.status}`);
          }
        },
        error: (error) => {
          // HttpErrorResponse — 4xx/5xx status or network failure
          // SECURITY: Log only status code, never error body (may contain PII).
          const safePath = req.url.split('?')[0];
          console.error(`[HTTP] ${req.method} ${safePath} → ERROR ${error.status}`);
        },
      }),

      /**
       * finalize() — runs when the Observable COMPLETES or ERRORS.
       * Like try/finally — guaranteed to run regardless of success or failure.
       *
       * Perfect for timing because it captures the total elapsed time
       * including both successful and failed requests.
       *
       * finalize vs tap:
       *   tap     — runs on EACH emission (next/error/complete separately)
       *   finalize — runs ONCE when the Observable terminates (either way)
       */
      finalize(() => {
        const elapsed = Date.now() - started;
        const safePath = req.url.split('?')[0];
        console.log(`[HTTP] ${req.method} ${safePath} completed in ${elapsed}ms`);
      }),
    );
  }
}
