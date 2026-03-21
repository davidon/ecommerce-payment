import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CreditCardPaymentComponent } from './credit-card-payment.component';

@NgModule({
  declarations: [CreditCardPaymentComponent],
  imports: [CommonModule, ReactiveFormsModule],
  exports: [CreditCardPaymentComponent],
})
export class CreditCardPaymentModule {}

