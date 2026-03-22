/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Credit Card Payment Module — Feature Module
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Groups all payment-related components into a single feature module.
 *   Encapsulates the payment form, card type selector, processing page,
 *   and confirmation page.
 *
 * Angular Concepts Demonstrated:
 *   - Q94 (NgModule anatomy):
 *       declarations — 4 components owned by this module.
 *       imports — SharedModule (which re-exports CommonModule, ReactiveFormsModule,
 *         plus pipes, directives, and StepNavigatorComponent).
 *       exports — 3 components exported for use by AppModule (card-type-selector
 *         is internal to CreditCardPaymentComponent, so not exported).
 *
 *   - Q95 (SharedModule import):
 *       Instead of importing CommonModule and ReactiveFormsModule separately,
 *       we import SharedModule which re-exports both plus custom pipes/directives.
 *
 *   - Q86 (Lazy loading — noted):
 *       In production, this module could be lazy-loaded via:
 *         { path: 'payment', loadChildren: () =>
 *           import('./credit-card-payment/credit-card-payment.module')
 *             .then(m => m.CreditCardPaymentModule) }
 *       This would reduce the initial bundle by deferring the payment code
 *       until the user navigates to the payment step.
 */

import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { CreditCardPaymentComponent } from './credit-card-payment.component';
import { CardTypeSelectorComponent } from './card-type-selector/card-type-selector.component';
import { PaymentProcessingComponent } from './payment-processing/payment-processing.component';
import { PaymentConfirmationComponent } from './payment-confirmation/payment-confirmation.component';

@NgModule({
  /**
   * Q94 (declarations): Components owned by this module.
   * CardTypeSelectorComponent is internal (extracting the card type radios
   * into a child component, demonstrating @Input/@Output pattern, Q8).
   */
  declarations: [
    CreditCardPaymentComponent,
    CardTypeSelectorComponent,
    PaymentProcessingComponent,
    PaymentConfirmationComponent,
  ],
  /**
   * Q95: SharedModule brings in CommonModule, ReactiveFormsModule,
   * CurrencyFormatPipe, HighlightDirective, and StepNavigatorComponent.
   */
  imports: [SharedModule],
  /**
   * Q94 (exports): Components available to modules that import this module.
   * CardTypeSelectorComponent is NOT exported — it's internal to the payment form.
   */
  exports: [
    CreditCardPaymentComponent,
    PaymentProcessingComponent,
    PaymentConfirmationComponent,
  ],
})
export class CreditCardPaymentModule {}

