/**
 * ===================================================================
 * Shop Component - Multi-step purchase flow container
 * ===================================================================
 *
 * Holds the 5-step checkout flow (cart -> checkout -> payment ->
 * processing -> confirmation) in a single routed view.
 * Each step is shown/hidden via *ngIf on PaymentStateService.step$.
 *
 * --- Q13: *ngIf Structural Directive ---
 * CONCEPT:
 *   *ngIf conditionally renders or removes DOM elements. When the expression
 *   is false/null/undefined, the element AND its children are completely
 *   removed from the DOM (not just hidden with CSS).
 *
 * COMPARISON - *ngIf vs [hidden]:
 *   *ngIf="condition"     -> Element is removed from DOM when false.
 *                            Component is destroyed and re-created.
 *                            No performance cost when hidden (no CD checks).
 *   [hidden]="!condition" -> Element stays in DOM but is hidden via CSS.
 *                            Component stays alive (lifecycle continues).
 *                            Still gets change detection checks.
 *
 * HERE: Each checkout step uses *ngIf to only render the active step.
 *   <app-shopping-cart *ngIf="(currentStep$ | async) === 'cart'">
 *   When step changes from 'cart' to 'checkout', ShoppingCartComponent is
 *   DESTROYED (ngOnDestroy fires) and CheckoutComponent is CREATED.
 *
 * --- Q58: async Pipe ---
 * CONCEPT:
 *   The async pipe subscribes to an Observable or Promise in the template
 *   and returns the latest emitted value. When the component is destroyed,
 *   the async pipe automatically unsubscribes (prevents memory leaks).
 *
 * COMPARISON - async pipe vs manual subscribe:
 *   Template: {{ currentStep$ | async }}
 *     -> Auto-subscribes, auto-unsubscribes, triggers OnPush CD
 *
 *   Manual: this.sub = this.currentStep$.subscribe(step => this.step = step);
 *           ngOnDestroy() { this.sub.unsubscribe(); }
 *     -> Must manually unsubscribe, more code, easy to leak
 *
 * HERE: `(currentStep$ | async) === 'cart'` in the template subscribes to
 *       the step Observable and compares each emission to decide which
 *       component to show.
 *
 * --- Q54: Service-based State Management ---
 * CONCEPT:
 *   Services are singleton objects that share data between components.
 *   Instead of passing data through @Input/@Output chains (prop drilling),
 *   components inject the service and access shared state directly.
 *
 * COMPARISON - Service vs @Input/@Output:
 *   Service:       Any component can inject and read/write shared state
 *   @Input/@Output: Parent must pass data down, child must emit events up
 *                   Gets cumbersome for deeply nested components
 *
 * HERE: PaymentStateService holds the current step state. ShopComponent,
 *       ShoppingCartComponent, CheckoutComponent, and PaymentComponent
 *       all inject the same service instance to coordinate the checkout flow.
 * ===================================================================
 */

import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { PaymentStateService, PaymentStep } from '../credit-card-payment/payment-state.service';

@Component({
  selector: 'app-shop',
  templateUrl: './shop.component.html',
  styleUrls: ['./shop.component.scss'],
  // Q100: standalone false - belongs to AppModule (declared in AppModule.declarations)
  standalone: false,
})
export class ShopComponent {
  // Q58: Observable that emits the current checkout step.
  // Used in template with `| async` pipe to reactively show/hide step components.
  // Type is Observable<PaymentStep> where PaymentStep = 'cart' | 'checkout' | 'form' | ...
  currentStep$: Observable<PaymentStep>;

  /**
   * Q54: Inject PaymentStateService to access shared checkout state.
   * `private` because only this class accesses it (currentStep$ is assigned
   * in the constructor, so the template reads currentStep$ directly).
   */
  constructor(private paymentState: PaymentStateService) {
    // Subscribe to the service's step$ BehaviorSubject.
    // The template uses: *ngIf="(currentStep$ | async) === 'cart'" (Q13 + Q58)
    this.currentStep$ = this.paymentState.step$;
  }
}
