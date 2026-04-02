/**
 * ===================================================================
 * App Module - Root NgModule
 * ===================================================================
 *
 * --- Q94: NgModule Metadata Properties ---
 * CONCEPT:
 *   Every NgModule has 5 key metadata properties:
 *     declarations - Components, directives, and pipes OWNED by this module.
 *                     A component can only be declared in ONE module.
 *     imports      - Other modules whose exported items this module needs.
 *     providers    - DI tokens registered at the module's injector level.
 *     exports      - Items this module shares with modules that import it.
 *     bootstrap    - The root component Angular renders on startup (root module only).
 *
 * COMPARISON - declarations vs imports vs providers:
 *   declarations: "I OWN these components"    (components you wrote)
 *   imports:      "I NEED these modules"      (modules you depend on)
 *   providers:    "I REGISTER these services"  (DI tokens for injection)
 *   exports:      "I SHARE these items"       (items available to importers)
 *
 * WITH NgModule:
 *   Angular knows which components belong together, what dependencies
 *   to load, and how to compile templates (SharedModule shares pipes globally).
 * WITHOUT NgModule (standalone components):
 *   Each component imports its own dependencies directly in @Component.imports.
 *   More fine-grained but can be verbose for large apps.
 *
 * --- Q95: SharedModule Pattern ---
 * CONCEPT:
 *   SharedModule is a module that groups commonly used declarations
 *   (pipes, directives, components) and re-exports them. Any module that
 *   imports SharedModule gets access to all shared items in one line.
 * HERE: Importing SharedModule gives us CurrencyFormatPipe, TimeAgoPipe,
 *       TruncatePipe, HighlightDirective, UnlessDirective, NavigationComponent,
 *       StepNavigatorComponent, plus CommonModule, FormsModule, ReactiveFormsModule.
 *
 * --- Q123/Q124: HTTP Interceptors & Chaining ---
 * CONCEPT:
 *   HTTP Interceptors are middleware that sit between HttpClient and the server.
 *   Every outgoing request and incoming response passes through the interceptor chain.
 *   They're registered via multi: true providers - Angular collects ALL providers
 *   for the same token into an array.
 *
 * COMPARISON - multi: true vs without:
 *   { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true }
 *   { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
 *   -> Both are registered. Angular calls them in order: Logging -> Auth.
 *
 *   WITHOUT multi: true:
 *   { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor }
 *   { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor }
 *   -> AuthInterceptor REPLACES LoggingInterceptor. Only Auth runs.
 *
 * HERE: Two interceptors registered in order:
 *   1. LoggingInterceptor - Logs request method/URL and response timing
 *   2. AuthInterceptor - Attaches JWT token and handles 401 auto-logout
 *
 * --- Q149: Global Error Handler ---
 * CONCEPT:
 *   Angular has a built-in ErrorHandler that logs errors to console.
 *   By providing a custom class with `{ provide: ErrorHandler, useClass: ... }`,
 *   we override this behavior to add logging, error reporting, etc.
 * HERE: GlobalErrorHandler replaces Angular's default. It catches unhandled
 *       exceptions (including async/Promise rejections) and would send them
 *       to an error tracking service in production.
 *
 * --- Q34/Q35: InjectionToken + Provider Types ---
 * CONCEPT:
 *   InjectionToken<T> creates a unique DI token for non-class values.
 *   `useValue` provides a static object. Other provider types:
 *     useClass:    Instantiate a class
 *     useExisting: Alias to another token
 *     useFactory:  Call a function to create the value
 * HERE: ORDER_CONFIG uses useValue to provide DEFAULT_ORDER_CONFIG object.
 *
 * Architecture:
 *   AppModule (root)
 *     +-- AppComponent (shell - router-outlet + navigation)
 *     +-- LoginComponent (auth entry)
 *     +-- ShopComponent (5-step checkout flow container)
 *     +-- ShoppingCartComponent / CheckoutComponent
 *     +-- ProductReviewsComponent / OrderHistoryComponent / InvoiceComponent
 *     +-- CreditCardPaymentModule (feature module)
 *     +-- SharedModule (pipes, directives, nav, step-navigator)
 * ===================================================================
 */

import { NgModule, ErrorHandler, APP_INITIALIZER } from '@angular/core';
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
import { InvoiceComponent } from './invoice/invoice.component';
import { MerchantSelectComponent } from './merchant-select/merchant-select.component';

// Q34 / Q35: InjectionToken + default config for DI
import { ORDER_CONFIG, DEFAULT_ORDER_CONFIG } from './models/product.model';
import {
  CHECKOUT_NOTIFIER,
  CATALOG_FEATURE_FLAGS,
  buildCatalogFeatureFlags,
} from './core/di.tokens';

// Q123 / Q124 (HTTP Interceptors): Chained via multi: true
import { LoggingInterceptor } from './core/logging.interceptor';
import { AuthInterceptor } from './core/auth.interceptor';
import { LoadingInterceptor } from './core/loading.interceptor';

// Q149 (Global Error Handler): Overrides Angular's default
import { GlobalErrorHandler } from './core/global-error-handler';
import { ToastService } from './services/toast.service';
import { AppBootstrapService, initAppBootstrap } from './core/app-bootstrap.service';

@NgModule({
  /**
   * Q94 (declarations):
   *   Components OWNED by this module. Each component can only be declared
   *   in ONE module. If another module needs these, it must import AppModule
   *   (but typically you'd move shared components to SharedModule instead).
   *
   *   Every component listed here can use items exported by the modules in
   *   the `imports` array (e.g., SharedModule's pipes and directives).
   */
  declarations: [
    AppComponent,                // Root component - shell with <router-outlet> (Q1)
    LoginComponent,              // Q125: Login page (per-merchant auth entry point)
    ShopComponent,               // Multi-step purchase flow container (Q13, Q58)
    ShoppingCartComponent,       // Step 1: Cart display
    CheckoutComponent,           // Step 2: Shipping address form
    ProductReviewsComponent,     // Browse & submit product reviews (Q101, Q108)
    MerchantSelectComponent,     // Landing page: merchant selection
    // OrderHistoryComponent — MOVED to OrderHistoryModule (Q64: lazy-loaded)
    InvoiceComponent,            // Printable invoice (Q142 route params)
  ],

  /**
   * Q94 (imports):
   *   Other modules whose exported declarations/services this module needs.
   *
   *   BrowserModule       - Required ONCE in the root module. Provides DOM rendering,
   *                         security sanitization, and CommonModule (*ngIf, *ngFor).
   *                         Feature modules use CommonModule instead (Q99).
   *   BrowserAnimationsModule - Enables Angular's animation system. Required for
   *                              route transitions (Q143). Import ONCE in root.
   *                              Alternative: NoopAnimationsModule disables all animations.
   *   HttpClientModule    - Registers HttpClient service. Required for HTTP_INTERCEPTORS
   *                         to work (Q123). Must be imported in root module.
   *   AppRoutingModule    - Our routing configuration (Q141). Uses RouterModule.forRoot().
   *   SharedModule        - Pipes, directives, components shared across the app (Q95).
   *   CreditCardPaymentModule - Feature module for payment form + processing.
   */
  imports: [
    BrowserModule,               // Q99: forRoot() implied - only in root module
    BrowserAnimationsModule,     // Q143: Required for [@routeAnimation] trigger
    HttpClientModule,            // Q123: Required for HTTP interceptors to work
    AppRoutingModule,            // Q141: Routing with guards (Q125) and params (Q142)
    SharedModule,                // Q95: Pipes, directives, nav, step-navigator
    CreditCardPaymentModule,     // Feature module: payment form + processing
  ],

  /**
   * Q94 (providers):
   *   DI tokens registered at the ROOT injector level. These services/values
   *   are available to ALL components, directives, pipes, and services in the app.
   *
   *   Note: Services with `providedIn: 'root'` (Q128) are automatically registered
   *   without being listed here. We only list providers that need special
   *   configuration (useValue, useClass, multi: true).
   */
  providers: [
    // Q34/Q35: InjectionToken with useValue provider.
    // Any component/service that injects ORDER_CONFIG gets DEFAULT_ORDER_CONFIG.
    // useValue -> provide a static value (vs useClass/useFactory/useExisting).
    { provide: ORDER_CONFIG, useValue: DEFAULT_ORDER_CONFIG },

    // Q35: useFactory provider. Flags are derived from ORDER_CONFIG at DI time.
    {
      provide: CATALOG_FEATURE_FLAGS,
      useFactory: buildCatalogFeatureFlags,
      deps: [ORDER_CONFIG],
    },

    // Q35: useExisting provider. CHECKOUT_NOTIFIER resolves to the SAME
    // singleton instance as ToastService (no duplicate notifier instance).
    { provide: CHECKOUT_NOTIFIER, useExisting: ToastService },

    // Q149: Override Angular's default ErrorHandler with our custom GlobalErrorHandler.
    // `provide: ErrorHandler` tells Angular: "whenever someone injects ErrorHandler,
    // give them GlobalErrorHandler instead." This is the useClass provider pattern.
    { provide: ErrorHandler, useClass: GlobalErrorHandler },

    // Q130: APP_INITIALIZER multi-provider.
    // Angular waits for this Promise to resolve BEFORE rendering AppComponent.
    {
      provide: APP_INITIALIZER,
      useFactory: initAppBootstrap,
      deps: [AppBootstrapService],
      multi: true,
    },

    // Q123/Q124: HTTP Interceptors registered with multi: true.
    // `multi: true` means Angular COLLECTS all providers for HTTP_INTERCEPTORS
    // into an array, instead of replacing previous ones.
    // ORDER MATTERS: Requests flow Logging -> Auth -> Server.
    //                Responses flow Server -> Auth -> Logging.
    { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true },
  ],

  /**
   * Q94 (bootstrap):
   *   The entry component that Angular renders on application startup.
   *   Angular finds the <app-root> selector in index.html and replaces it
   *   with AppComponent's template. Only the root module has `bootstrap`.
   *
   *   Bootstrap flow: main.ts -> platformBrowserDynamic().bootstrapModule(AppModule)
   *     -> Angular reads bootstrap: [AppComponent]
   *     -> Finds <app-root> in index.html
   *     -> Renders AppComponent's template there
   */
  bootstrap: [AppComponent],
})
export class AppModule {}
