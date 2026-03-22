/**
 * ═══════════════════════════════════════════════════════════════════
 * Auth Interceptor — Attaches auth token to outgoing HTTP requests
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q123 (HttpInterceptor):  Clones request and adds Authorization header.
 * Q124 (Chaining):  Runs after LoggingInterceptor in the chain.
 */

import { Injectable } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler,
  HttpEvent, HttpErrorResponse,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // In a real app, we'd attach a JWT token:
    // const token = this.authService.getToken();
    // const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    // For demo, we just pass through and watch for 401s
    return next.handle(req).pipe(
      tap({
        error: (error) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            this.authService.logout();
          }
        },
      }),
    );
  }
}
