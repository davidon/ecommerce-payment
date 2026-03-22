/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App Component — Application Shell
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   The root component that serves as the application shell. Renders the
 *   correct page component based on the current step from PaymentStateService.
 *   Acts as the "router" in this step-based architecture.
 *
 * Angular Concepts Demonstrated:
 *   - Q1 (Component metadata):
 *       selector — 'app-root' matches <app-root> in index.html.
 *       templateUrl / styleUrls — external template and styles.
 *       standalone: false — NgModule-based (not standalone component, Q100).
 *
 *   - Q58 (async pipe):
 *       currentStep$ is an Observable subscribed via | async in the template.
 *       The async pipe automatically subscribes on render and unsubscribes
 *       on destroy — preventing memory leaks. No manual .subscribe() here.
 *
 *   - Q38 (BehaviorSubject via service):
 *       PaymentStateService.step$ is a BehaviorSubject so this component
 *       always has the current step value, even if it subscribes late.
 *
 *   - Q19 (*ngIf vs [hidden]):
 *       *ngIf is used to switch between pages. Each page component is
 *       DESTROYED when its step is not active and CREATED when it becomes
 *       active. This triggers ngOnInit/ngOnDestroy lifecycle hooks.
 *       [hidden] would keep all 5 components alive simultaneously.
 *
 *   - Q82 (constructor vs ngOnInit):
 *       Constructor used for DI only. The Observable assignment could also
 *       go in ngOnInit, but it's simple enough for the constructor.
 *
 * Architecture:
 *   AppComponent is the shell that renders one of 5 page components:
 *     'cart'         → ShoppingCartComponent
 *     'checkout'     → CheckoutComponent
 *     'form'         → CreditCardPaymentComponent
 *     'processing'   → PaymentProcessingComponent
 *     'confirmation' → PaymentConfirmationComponent
 *
 *   In production with routing (Q61), each step would be a route:
 *     { path: 'cart', component: ShoppingCartComponent }
 *     { path: 'checkout', component: CheckoutComponent, canActivate: [CartGuard] }
 *     etc.
 *   The route guards (Q65) would prevent users from skipping steps.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { PaymentStateService, PaymentStep } from './credit-card-payment/payment-state.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false,  // Q100: NgModule-based component, not standalone
})
export class AppComponent {
  title = 'credit-card-payment-app';

  /**
   * Observable of the current step — drives which page component is rendered.
   * Subscribed in the template via | async (Q58) for automatic lifecycle management.
   * BehaviorSubject (Q38) ensures this always has a value ('cart' initially).
   */
  currentStep$: Observable<PaymentStep>;

  /**
   * Constructor — DI only (Q82).
   * PaymentStateService is a singleton (Q31 providedIn: 'root') — same instance
   * used by all page components for cross-component communication.
   */
  constructor(private paymentState: PaymentStateService) {
    this.currentStep$ = this.paymentState.step$;
  }
}
