/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Promo Code Service
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Validates promo codes server-side after sync checks pass.
 *   Returns a discount amount for valid codes; error for invalid/expired ones.
 *
 * Angular Concepts Demonstrated:
 *   - Q44 (Async Validator):
 *       validatePromoCode() returns an AsyncValidatorFn that Angular calls
 *       AFTER all sync validators pass. While the Observable is pending,
 *       the control stays in PENDING status — parent can show a spinner:
 *         *ngIf="control.pending"   → "Checking promo code…"
 *         *ngIf="control.valid"     → show discount badge
 *         *ngIf="control.hasError('invalidPromo')" → "Code not found"
 *         *ngIf="control.hasError('expiredPromo')" → "Code expired"
 *
 *   - Q71 (HttpClient + Observable):
 *       In production this would be: this.http.get('/api/promo/validate').
 *       Here we simulate a 600ms network round-trip with timer(600).
 *
 *   - Q54 (take(1)):
 *       The validator Observable must COMPLETE — Angular won't update
 *       the control status until the Observable completes. take(1) + of()
 *       ensure the Observable completes after emitting one value.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { Observable, of, timer } from 'rxjs';
import { map, switchMap, take } from 'rxjs/operators';

export interface PromoResult {
  valid: boolean;
  expired?: boolean;
  discountPercent?: number;
  label?: string;
}

/** Simulated promo code database — in production, call /api/promo/validate */
const VALID_PROMOS: Record<string, PromoResult> = {
  'SAVE10':  { valid: true, discountPercent: 10, label: '10% Off' },
  'SAVE20':  { valid: true, discountPercent: 20, label: '20% Off' },
  'FREESHIP': { valid: true, discountPercent: 0,  label: 'Free Shipping' },
  'EXPIRED':  { valid: false, expired: true, discountPercent: 0 },
};

@Injectable({ providedIn: 'root' })
export class PromoCodeService {

  /**
   * Q44 (AsyncValidatorFn):
   * Returns an async validator function.
   * Signature: AsyncValidatorFn = (control) => Observable<ValidationErrors | null>
   *
   * Angular calls it AFTER all sync validators pass (non-empty, pattern OK, etc.).
   * While the Observable is open, the control's status is 'PENDING'.
   * The Observable MUST complete — using pipe(take(1)) on the timer ensures this.
   *
   * Real-world equivalent:
   *   return (control) => this.http
   *     .get<PromoResult>(`/api/promo/${control.value}`)
   *     .pipe(map(r => r.valid ? null : { invalidPromo: true }));
   */
  validatePromoCode(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const code = (control.value as string)?.trim().toUpperCase();

      if (!code) {
        return of(null);  // empty — handled by Validators.required
      }

      /**
       * Simulate 600ms server latency.
       * timer(600) emits once after 600ms then completes.
       * switchMap transforms that tick into the validation result.
       */
      return timer(600).pipe(
        take(1),
        switchMap(() => {
          const promo = VALID_PROMOS[code];

          if (!promo) {
            return of({ invalidPromo: true } as ValidationErrors);
          }
          if (promo.expired) {
            return of({ expiredPromo: true } as ValidationErrors);
          }

          // Store the discount on the control so the template can show the badge.
          // Q44: return null = no errors = control becomes VALID.
          (control as any)._promoResult = promo;
          return of(null);
        }),
      );
    };
  }

  /**
   * Retrieve the promo result after successful validation.
   * Used by CheckoutComponent to apply the discount to the order.
   */
  getPromoResult(control: AbstractControl): PromoResult | null {
    return (control as any)._promoResult ?? null;
  }
}
