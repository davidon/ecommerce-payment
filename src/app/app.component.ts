import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { PaymentStateService, PaymentStep } from './credit-card-payment/payment-state.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false,
})
export class AppComponent {
  title = 'credit-card-payment-app';

  /** Current step — drives which page component is shown in the template */
  currentStep$: Observable<PaymentStep>;

  constructor(private paymentState: PaymentStateService) {
    this.currentStep$ = this.paymentState.step$;
  }
}
