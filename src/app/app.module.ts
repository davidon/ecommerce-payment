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

import { NgModule, ErrorHandler } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SharedModule } from './shared/shared.module';
import { CreditCardPaymentModule } from './credit-card-payment/credit-card-payment.module';

// Page components declared in AppModule (not part of a feature module)
import { ShoppingCartComponent } from './shopping-cart/shopping-cart.component';
import { CheckoutComponent } from './checkout/checkout.component';
import { LoginComponent } from './login/login.component';
import { ShopComponent } from './shop/shop.component';
import { ProductReviewsComponent } from './reviews/product-reviews.component';
import { OrderHistoryComponent } from './order-history/order-history.component';
import { InvoiceComponent } from './invoice/invoice.component';

// Q34 / Q35: InjectionToken + default config for DI
import { ORDER_CONFIG, DEFAULT_ORDER_CONFIG } from './models/product.model';

// Q123 / Q124 (HTTP Interceptors): Chained via multi: true
import { LoggingInterceptor } from './core/logging.interceptor';
import { AuthInterceptor } from './core/auth.interceptor';

// Q149 (Global Error Handler): Overrides Angular's default
import { GlobalErrorHandler } from './core/global-error-handler';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,                // Q125: Login page (auth entry point)
    ShopComponent,                 // Multi-step purchase flow container
    ShoppingCartComponent,         // Step 1: Cart
    CheckoutComponent,             // Step 2: Shipping address
    ProductReviewsComponent,       // Browse & submit product reviews
    OrderHistoryComponent,         // Past orders list
    InvoiceComponent,              // Printable invoice (Q142 route params)
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,       // Q143: Required for route animations
    HttpClientModule,              // Q123: Required for HTTP interceptors
    AppRoutingModule,              // Q141: Routing with guards
    SharedModule,                  // Q95: Pipes, directives, nav, step-navigator
    CreditCardPaymentModule,       // Feature module: payment form + processing
  ],
  providers: [
    { provide: ORDER_CONFIG, useValue: DEFAULT_ORDER_CONFIG },
    // Q149 (Global Error Handler)
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    // Q123 / Q124 (HTTP Interceptors): Registered in order with multi: true
    { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
  ],

  /** Q94 (bootstrap): AppComponent is the entry point rendered in index.html's <app-root> */
  bootstrap: [AppComponent],
})
export class AppModule {}
