import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CreditCardPaymentComponent } from './credit-card-payment.component';
import { CardTypeSelectorComponent } from './card-type-selector/card-type-selector.component';
import { PaymentProcessingComponent } from './payment-processing/payment-processing.component';
import { PaymentConfirmationComponent } from './payment-confirmation/payment-confirmation.component';

@NgModule({
  declarations: [
    CreditCardPaymentComponent,
    CardTypeSelectorComponent,
    PaymentProcessingComponent,
    PaymentConfirmationComponent,
  ],
  imports: [CommonModule, ReactiveFormsModule],
  exports: [
    CreditCardPaymentComponent,
    PaymentProcessingComponent,
    PaymentConfirmationComponent,
  ],
})
export class CreditCardPaymentModule {}

