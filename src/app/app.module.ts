import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { CreditCardPaymentModule } from './credit-card-payment/credit-card-payment.module';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, CreditCardPaymentModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
