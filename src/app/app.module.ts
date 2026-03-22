/**
 * ═══════════════════════════════════════════════════════════════════════════
 * App Module — Root NgModule
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Root module that bootstraps the application. Declares top-level components
 *   and imports feature/shared modules.
 *
 * Angular Concepts Demonstrated:
 *   - Q94 (declarations, imports, providers, exports, bootstrap):
 *       declarations — components OWNED by this module (AppComponent +
 *         page components that are not part of a feature module).
 *       imports      — other modules this module depends on.
 *       providers    — DI tokens registered at the root level.
 *       bootstrap    — the entry component Angular renders on startup.
 *       exports      — not needed here since AppModule is the root.
 *
 *   - Q95 (SharedModule):  Importing SharedModule brings in CurrencyFormatPipe,
 *     HighlightDirective, StepNavigatorComponent, plus CommonModule, FormsModule,
 *     ReactiveFormsModule — all in one import line.
 *
 *   - Q34 / Q35 (InjectionToken + useValue):
 *       ORDER_CONFIG is registered with useValue provider. Any component/service
 *       that injects @Inject(ORDER_CONFIG) gets the DEFAULT_ORDER_CONFIG object.
 *       This is the "provider types" pattern from Q35.
 *
 *   - Q96 (Environment files):
 *       In production, apiUrl from environment.ts would be used for HTTP calls.
 *       The file swap happens in angular.json (environment.ts → environment.prod.ts).
 *
 *   - Q99 (forRoot/forChild):
 *       BrowserModule.forRoot() is implied — only imported ONCE in the root module.
 *       Feature modules use CommonModule instead (never import BrowserModule twice).
 *       If SharedModule provided singleton services, we'd use forRoot/forChild pattern.
 *
 * Architecture:
 *   AppModule (root)
 *     ├── AppComponent (shell — step switcher)
 *     ├── ShoppingCartComponent (step: 'cart')
 *     ├── CheckoutComponent (step: 'checkout')
 *     ├── CreditCardPaymentModule (feature module — steps: 'form', 'processing', 'confirmation')
 *     │     ├── CreditCardPaymentComponent
 *     │     ├── CardTypeSelectorComponent
 *     │     ├── PaymentProcessingComponent
 *     │     └── PaymentConfirmationComponent
 *     └── SharedModule (re-exports CommonModule, pipes, directives, step navigator)
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
import { SharedModule } from './shared/shared.module';
import { CreditCardPaymentModule } from './credit-card-payment/credit-card-payment.module';
import { ShoppingCartComponent } from './shopping-cart/shopping-cart.component';
import { CheckoutComponent } from './checkout/checkout.component';

// Q34 / Q35: InjectionToken + default config for DI
import { ORDER_CONFIG, DEFAULT_ORDER_CONFIG } from './models/product.model';

@NgModule({
  /**
   * Q94 (declarations):
   * Components owned by AppModule. A component can only be declared in ONE module.
   * ShoppingCartComponent and CheckoutComponent are declared here because they
   * are top-level page components not part of a feature module.
   * CreditCardPaymentComponent is declared in CreditCardPaymentModule instead.
   */
  declarations: [
    AppComponent,
    ShoppingCartComponent,
    CheckoutComponent,
  ],

  /**
   * Q94 (imports):
   * BrowserModule — root module MUST import this (provides ngIf, ngFor, etc + browser bootstrap).
   * SharedModule — brings in CurrencyFormatPipe, HighlightDirective, StepNavigatorComponent (Q95).
   * CreditCardPaymentModule — feature module with payment-related components.
   */
  imports: [
    BrowserModule,
    SharedModule,
    CreditCardPaymentModule,
  ],

  /**
   * Q94 (providers) + Q34 / Q35 (InjectionToken + useValue):
   * ORDER_CONFIG token is registered with the DEFAULT_ORDER_CONFIG value.
   * Any component/service can inject it: @Inject(ORDER_CONFIG) config: OrderConfig
   *
   * In production, you might use useFactory to load config from an API:
   *   { provide: ORDER_CONFIG, useFactory: loadConfigFn, deps: [HttpClient] }
   */
  providers: [
    { provide: ORDER_CONFIG, useValue: DEFAULT_ORDER_CONFIG },
  ],

  /** Q94 (bootstrap): AppComponent is the entry point rendered in index.html's <app-root> */
  bootstrap: [AppComponent],
})
export class AppModule {}
