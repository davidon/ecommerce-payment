/**
 * ═══════════════════════════════════════════════════════════════════
 * Logging Interceptor — Logs HTTP request duration
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q123 (HttpInterceptor):  Intercepts every HTTP request/response.
 * Q124 (Chaining interceptors):  Registered with multi: true;
 *       runs in registration order.
 * Q121 (multi: true):  Allows multiple interceptors under HTTP_INTERCEPTORS.
 */

import { Injectable } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler,
  HttpEvent, HttpResponse,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, finalize } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const started = Date.now();

    return next.handle(req).pipe(
      tap({
        next: (event) => {
          if (event instanceof HttpResponse) {
            console.log(`[HTTP] ${req.method} ${req.url} → ${event.status}`);
          }
        },
        error: (error) => {
          console.error(`[HTTP] ${req.method} ${req.url} → ERROR`, error.status);
        },
      }),
      finalize(() => {
        const elapsed = Date.now() - started;
        console.log(`[HTTP] ${req.method} ${req.url} completed in ${elapsed}ms`);
      }),
    );
  }
}
