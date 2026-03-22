/**
 * ═══════════════════════════════════════════════════════════════════
 * Global Error Handler — Catches all unhandled errors app-wide
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q149 (ErrorHandler):  Overrides Angular's default ErrorHandler.
 *       Logs errors and could report to a monitoring service.
 *       Uses Injector to avoid circular DI dependencies.
 */

import { ErrorHandler, Injectable, Injector } from '@angular/core';
import { Router } from '@angular/router';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private injector: Injector) {}

  handleError(error: any): void {
    const originalError = error.rejection ?? error;

    console.error('[GlobalErrorHandler] Unhandled error:', originalError);

    // In production, you would report to a monitoring service here:
    // const errorService = this.injector.get(ErrorReportingService);
    // errorService.report({ message: originalError.message, stack: originalError.stack });
  }
}
