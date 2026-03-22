import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CreditCardPaymentComponent } from './credit-card-payment.component';
import { CardTypeSelectorComponent } from './card-type-selector/card-type-selector.component';

@NgModule({
  declarations: [CreditCardPaymentComponent, CardTypeSelectorComponent],
  imports: [CommonModule, ReactiveFormsModule],
  exports: [CreditCardPaymentComponent],
})
export class CreditCardPaymentModule {}

