/**
 * ═══════════════════════════════════════════════════════════════════
 * Shop Component — Multi-step purchase flow container
 * ═══════════════════════════════════════════════════════════════════
 *
 * Holds the 5-step checkout flow (cart → checkout → payment →
 * processing → confirmation) in a single routed view.
 * Each step is shown/hidden via *ngIf on PaymentStateService.step$.
 *
 * Q13 (*ngIf):      Conditional step rendering.
 * Q58 (async pipe): Subscribe to step$ in template.
 * Q54 (service):    PaymentStateService drives navigation between steps.
 */

import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { PaymentStateService, PaymentStep } from '../credit-card-payment/payment-state.service';

@Component({
  selector: 'app-shop',
  templateUrl: './shop.component.html',
  styleUrls: ['./shop.component.scss'],
  standalone: false,
})
export class ShopComponent {
  currentStep$: Observable<PaymentStep>;

  constructor(private paymentState: PaymentStateService) {
    this.currentStep$ = this.paymentState.step$;
  }
}
