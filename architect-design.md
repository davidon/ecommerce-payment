# Architecture & Design

## Project Structure

```
src/app/
├── app.module.ts                          ← Root NgModule (providers, interceptors, error handler)
├── app.component.ts / .html / .scss       ← Shell: navigation + router-outlet + route animations
├── app-routing.module.ts                  ← Route config (eager + lazy), guards, resolvers
│
├── core/                                  ← Singletons: interceptors, tokens, bootstrap, error handling
│   ├── app-bootstrap.service.ts           ← APP_INITIALIZER pre-render config loader
│   ├── auth.interceptor.ts                ← JWT token attachment + 401 auto-logout
│   ├── loading.interceptor.ts             ← Request counting → global loading spinner
│   ├── logging.interceptor.ts             ← Request/response timing logs
│   ├── global-error-handler.ts            ← ErrorHandler override for crash reporting
│   ├── order.resolver.ts                  ← Functional ResolveFn for invoice route
│   ├── route-animations.ts                ← Angular animation trigger for page transitions
│   └── di.tokens.ts                       ← InjectionToken definitions + factory providers
│
├── guards/
│   ├── auth.guard.ts                      ← Class-based CanActivate (login + role check)
│   ├── role.guard.ts                      ← Functional CanActivateFn using inject()
│   └── unsaved-changes.guard.ts           ← CanDeactivate (dirty form confirmation)
│
├── models/
│   ├── product.model.ts                   ← Product, CartItem, OrderConfig interfaces + sample data
│   └── address.model.ts                   ← ShippingAddress interface + postal regex configs
│
├── services/
│   ├── auth.service.ts                    ← BehaviorSubject auth state, login/logout, token getter
│   ├── cart.service.ts                    ← Reactive cart state, computed totals via pipe+map
│   ├── loading.service.ts                 ← Request ref-count → loading$ boolean stream
│   ├── order-history.service.ts           ← Order storage, Subject variants, scan stats, shareReplay
│   ├── payment-http.service.ts            ← Typed HttpClient CRUD, retry backoff, forkJoin, upload
│   ├── promo-code.service.ts              ← AsyncValidatorFn with timer+switchMap
│   ├── review.service.ts                  ← Product reviews BehaviorSubject store
│   └── toast.service.ts                   ← Dynamic component creation via ViewContainerRef
│
├── shared/
│   ├── shared.module.ts                   ← Re-exports CommonModule, FormsModule, ReactiveFormsModule
│   ├── components/
│   │   ├── navigation/                    ← Nav bar: routerLink, routerLinkActive, auth-driven
│   │   ├── product-card/                  ← Multi-slot ng-content, ContentChildren, Renderer2
│   │   ├── step-navigator/                ← Progress bar: Input/Output, ngOnChanges, trackBy
│   │   ├── promo-countdown/               ← Standalone component, OnPush timer, markForCheck
│   │   ├── star-rating-control/           ← ControlValueAccessor, NG_VALUE_ACCESSOR
│   │   └── toast/                         ← Dynamic component, ViewEncapsulation.None
│   ├── directives/
│   │   ├── highlight.directive.ts         ← HostBinding, HostListener, exportAs
│   │   └── unless.directive.ts            ← Custom structural directive: TemplateRef + ViewContainerRef
│   ├── pipes/
│   │   ├── currency-format.pipe.ts        ← Pure pipe with optional arguments
│   │   ├── time-ago.pipe.ts               ← Impure pipe for relative time display
│   │   └── truncate.pipe.ts              ← Pure multi-argument pipe
│   └── rxjs/
│       └── operators.ts                   ← Custom pipeable operator: withTimestamp<T>()
│
├── login/                                 ← Reactive login form, query-param returnUrl redirect
├── shop/                                  ← Multi-step flow container (cart→checkout→payment)
├── shopping-cart/                         ← Cart display: ViewChildren, trackBy, DI tokens
├── checkout/                              ← Shipping form: FormArray, async validator, cross-field
├── credit-card-payment/
│   ├── credit-card-payment.module.ts      ← Feature module
│   ├── credit-card-payment.component.*    ← Card form: Luhn, formatters, exhaustMap submit
│   ├── card-type-selector/                ← Child component: Input/Output card type radios
│   ├── payment-processing/                ← NgZone.runOutsideAngular, setInterval, markForCheck
│   └── payment-confirmation/              ← Receipt: takeUntil cleanup, order persistence
├── order-history/
│   ├── order-history.module.ts            ← Lazy-loaded feature module (RouterModule.forChild)
│   └── order-history.component.*          ← combineLatest filtering, @defer, ngTemplateOutlet
├── invoice/                               ← Route-param driven invoice, resolver data, OnPush
└── reviews/                               ← Product reviews: switchMap, forkJoin, CVA star-rating
```

---

## Feature → Technology Matrix

| Feature | Technologies Used |
|---|---|
| **Authentication** | BehaviorSubject state, 3 user roles (customer/merchant/admin), class-based CanActivate guard, functional CanActivateFn, `inject()`, UrlTree redirect, role-based route data, MerchantGuard ownership check |
| **Multi-Merchant** | MerchantService registry, BehaviorSubject active merchant, merchantResolver, route-scoped `/m/:slug/...`, per-merchant branding (logo/color/products), ownerUsername linking, MerchantSelectComponent landing page |
| **Merchant Portal** | Lazy-loaded MerchantPortalModule, dashboard (stats/quick actions), product CRUD (add/edit/toggle stock/remove), order management (status updates), settings (branding editor), MerchantGuard protection |
| **Admin Portal** | Lazy-loaded AdminModule, admin-specific login, merchant list CRUD, owner assignment, merchant detail view, AdminGuard role check |
| **HTTP Layer** | HttpClient typed CRUD, HttpParams/HttpHeaders, retry with exponential backoff, forkJoin parallel requests, switchMap search cancellation, observe modes (body/response/events), file upload with progress |
| **Interceptor Chain** | Three-interceptor pipeline: logging (timing) → auth (token attachment + 401) → loading (request counting). All via `HTTP_INTERCEPTORS` multi-provider. Request immutability via `req.clone()` |
| **Global Error Handling** | Custom `ErrorHandler` override, `Injector.get()` for lazy dependency resolution, error type routing (HttpErrorResponse vs Error) |
| **App Bootstrap** | `APP_INITIALIZER` multi-provider, factory function returns Promise, blocks rendering until config loaded |
| **Routing** | Eager routes + 3 lazy-loaded modules (`OrderHistoryModule`, `MerchantPortalModule`, `AdminModule`), multi-merchant `/m/:slug/...` routing, route params (`:orderId`, `:merchantSlug`), query params (`returnUrl`), route data, functional resolver, merchantResolver, wildcard redirect, route animations |
| **Route Animations** | `trigger/transition/query/group/animate` definitions, `[@routeAnimation]` binding, route data animation keys |
| **Reactive Forms** | FormBuilder, FormGroup, FormArray (dynamic fields), sync validators (Luhn, expiry, name, postal), async validators (promo code with timer+switchMap), cross-field validators (password match), dynamic validator swapping (`setValidators`), `valueChanges` stream |
| **Custom Form Control** | `ControlValueAccessor` interface, `NG_VALUE_ACCESSOR` multi-provider with `forwardRef`, star-rating widget |
| **State Management** | BehaviorSubject services as single source of truth, `asObservable()` for encapsulation, `getValue()` for sync snapshots, computed streams via `pipe(map(...))` |
| **RxJS Patterns** | `combineLatest` view-model composition, `switchMap` search cancellation, `exhaustMap` submit de-duplication, `scan` state accumulation, `shareReplay` multicast caching, `takeUntil` destroy cleanup, `debounceTime + distinctUntilChanged` input filtering, custom pipeable operator (`withTimestamp`) |
| **Change Detection** | `OnPush` strategy across all leaf components, `ChangeDetectorRef.markForCheck()` for zone-external updates, `NgZone.runOutsideAngular()` for high-frequency intervals, `async` pipe as primary trigger |
| **Content Projection** | Multi-slot `ng-content` with `select` attributes, `ContentChild` for single query, `ContentChildren` + `QueryList.changes` for live collections, `Renderer2` for SSR-safe DOM manipulation |
| **Dynamic Components** | `ViewContainerRef.createComponent()` for toast notifications, `ComponentRef` instance property wiring, lifecycle cleanup via `destroy()` |
| **Template Patterns** | `ng-template` + `ngTemplateOutlet` with context, `ng-container` for structural directive grouping, `@defer (on idle)` with `@placeholder`, `*appUnless` custom structural directive |
| **Directives** | Attribute directive: `@HostBinding`, `@HostListener`, `exportAs` for template API access. Structural directive: `TemplateRef`, `ViewContainerRef`, `createEmbeddedView`/`clear` |
| **Pipes** | Pure pipes (currency, truncate), impure pipe (timeAgo), multi-argument pipes, `async` pipe for Observable subscription |
| **DI System** | `providedIn: 'root'` tree-shakable singletons, `InjectionToken<T>` for non-class values, `useValue`/`useClass`/`useFactory`/`useExisting` provider recipes, `multi: true` array providers, `@Optional`/`@Inject` decorators, `inject()` function in functional guards |
| **Module Architecture** | Root NgModule (`AppModule`), feature module (`CreditCardPaymentModule`), 3 lazy-loaded modules (`OrderHistoryModule`, `MerchantPortalModule`, `AdminModule` with `forChild`), shared module (`SharedModule` for re-export) |
| **Testing** | Component tests with `TestBed`, service mocking with `jasmine.createSpyObj`, `fakeAsync`/`tick` for async validators, directive tests with host components, pipe unit tests, `HttpTestingController` for HTTP assertions, `NO_ERRORS_SCHEMA` for shallow rendering |
| **Lazy Loading** | `loadChildren: () => import(...)` dynamic import, `RouterModule.forChild()` in feature modules, produces 3 separate JS chunks (order-history, merchant-portal, admin) |
| **Security** | PAN masking (never raw card number in state), token origin allowlist (Bearer sent only to own API), open redirect prevention (returnUrl validation), production-safe logging (query params stripped, errors redacted via `isDevMode()`), password complexity (regex pattern), Angular auto-sanitization (no innerHTML bypass) |
| **SEO** | Per-route `Title`/`Meta` services, `<meta description>` + `<meta keywords>` targeting "cheap vitamins supplements OTC", Open Graph + Twitter Card meta, JSON-LD Schema.org `WebSite` + `Organization` structured data, semantic product catalogue (vitamin/supplement names + descriptions) |

---

## SEO Architecture

```
index.html (static — crawled before Angular bootstraps)
├── <title>NutriVita — Cheapest Vitamins, Supplements & OTC...</title>
├── <meta name="description" content="Buy the cheapest vitamins...">
├── <meta name="keywords" content="cheap vitamins, discount supplements...">
├── <meta property="og:*" ...>          ← Facebook / LinkedIn previews
├── <meta name="twitter:*" ...>         ← Twitter card previews
├── <script type="application/ld+json"> ← Schema.org WebSite + Organization
│
└── AppComponent.ngOnInit()  (dynamic — updates on each navigation)
    └── router.events → NavigationEnd
        └── ActivatedRoute.data['seo']
            ├── Title.setTitle(seo.title)
            └── Meta.updateTag({ name: 'description', content: seo.description })

Route data example:
  { path: 'shop', data: {
    animation: 'shop',
    seo: {
      title: 'Shop Cheap Vitamins & Supplements — NutriVita',
      description: 'Browse our discount catalogue of vitamins...',
    }
  }}
```

### Product Catalogue (SEO-optimised)

| Product | Price | Category | SEO Keywords |
|---------|-------|----------|-------------|
| Vitamin D3 5000 IU | $9.99 | Vitamins | vitamin D3, immune support, bone health |
| Omega-3 Fish Oil 1000mg | $14.99 | Supplements | omega-3, EPA/DHA, heart health, brain health |
| Daily Multivitamin | $12.49 | Vitamins | multivitamin, A-Z vitamins, daily health |
| Probiotic 50 Billion CFU | $19.99 | Supplements | probiotic, gut health, digestive health |
| Zinc 50mg + Vitamin C | $7.99 | OTC Health | zinc, vitamin C, immune defense |
| Magnesium Glycinate 400mg | $16.99 | Supplements | magnesium, sleep, muscle recovery |

---

## Security Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Security Layers                                │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌─── Angular Built-in ──────────────────────────────────────────┐   │
│  │ • Auto-sanitization of all template bindings (XSS)             │   │
│  │ • No innerHTML / bypassSecurityTrust usage                     │   │
│  │ • Renderer2 for DOM manipulation (no nativeElement)            │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─── Payment Data Protection (PCI-DSS) ─────────────────────────┐   │
│  │ • Card number masked BEFORE entering PaymentStateService       │   │
│  │ • CVV never stored — used transiently in form only             │   │
│  │ • Order history contains only masked card display values       │   │
│  │ • In production: PSP hosted fields (Stripe/Braintree)         │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─── Authentication & Authorization ────────────────────────────┐   │
│  │ • Token in memory only (never localStorage — XSS safe)        │   │
│  │ • AuthInterceptor: origin-allowlisted token attachment         │   │
│  │ • Auto-logout on 401 + redirect to /login                     │   │
│  │ • 3 user roles: customer, merchant owner, admin                │   │
│  │ • 4 route guards: AuthGuard, roleGuard, MerchantGuard, Admin  │   │
│  │ • MerchantGuard: verifies ownership (slug match or admin)     │   │
│  │ • Route guards (UX only) — server must enforce independently  │   │
│  │ • returnUrl validated (blocks // and absolute URLs)            │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─── Logging & Error Handling ──────────────────────────────────┐   │
│  │ • HTTP logs: query params stripped (no token/PII leakage)     │   │
│  │ • GlobalErrorHandler: isDevMode() gates verbose output        │   │
│  │ • Production: sanitized message only + monitoring service     │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌─── Input Validation ──────────────────────────────────────────┐   │
│  │ • Password: min 8 chars + uppercase + lowercase + digit + sym │   │
│  │ • Card number: Luhn + length + type-specific prefix           │   │
│  │ • Expiry: format + future date validation                     │   │
│  │ • Postal code: dynamic regex per country                      │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

### OWASP Top 10 Coverage

| OWASP Category | Mitigation in This Project |
|---------------|---------------------------|
| A01 Broken Access Control | Route guards (UX) — AuthGuard, roleGuard, MerchantGuard, AdminGuard, returnUrl validation, role checks — server enforcement required |
| A02 Cryptographic Failures | PAN masked before state storage, CVV never persisted, demo token not used in prod |
| A03 Injection | Angular auto-sanitization, no innerHTML, Renderer2 for DOM, no eval() |
| A05 Security Misconfiguration | CSP recommended (server-side), environment-separated API URLs |
| A07 Auth Failures | Strong password policy, token origin allowlist, in-memory token storage |
| A09 Logging Failures | Query params stripped, isDevMode() error gating, no PII in logs |

---

## Data Flow

```
User → MerchantSelectComponent → Select merchant
                                       ↓
                              MerchantService.setActiveMerchant(slug)
                                       ↓
                              Router: /m/:merchantSlug/login
                                       ↓
User → LoginComponent → AuthService.login()
                              ↓
                       BehaviorSubject<User|null>
                       (role: customer | merchant | admin)
                              ↓
          ┌─────────────┴──────────────────┐
          ↓                              ↓
   NavigationComponent            Guards (AuthGuard,
   (isLoggedIn$ | async,           roleGuard, MerchantGuard)
    role-aware links)                    ↓
                              Router activates route based on role
                                         ↓
          ┌────────────────────┬───────────────────┬─────────────────┐
          ↓ (customer)             ↓ (merchant owner)    ↓ (admin)
   /m/:slug/shop             /m/:slug/manage        /admin/dashboard
   ShopComponent             MerchantPortalModule   AdminModule
   (step-based flow)         (lazy-loaded)          (lazy-loaded)
          ↓                        ↓                      ↓
  ┌───────┴─────────┐    ┌──────┴────────┐     Merchant CRUD
  ↓       ↓         ↓    ↓      ↓        ↓     Owner Assignment
 Cart  Checkout  Payment  Dash  Products  Orders
  ↓       ↓         ↓                Settings
CartSvc  PaySvc   PaySvc
(items$)(addr$)  (data$)
                    ↓
            Processing → Confirmation
            (NgZone)     (order save)
```

### Multi-Merchant Route Flow

```
/                              → MerchantSelectComponent (pick a merchant)
│                                 ┌──────────────┬─────────────┐
│                                 ↓              ↓             ↓
├─ /m/nutrivita/...           /m/fitfuel/...  /m/herbalzen/...
│     ├─ login          (merchantResolver validates slug first)
│     ├─ shop           [AuthGuard]
│     ├─ reviews        [AuthGuard, roleGuard]
│     ├─ orders         [AuthGuard] (lazy: OrderHistoryModule)
│     ├─ invoice/:id    [AuthGuard] (orderResolver)
│     └─ manage/...     [MerchantGuard] (lazy: MerchantPortalModule)
│          ├─ ∅            → MerchantDashboardComponent
│          ├─ products      → MerchantProductsComponent
│          ├─ orders        → MerchantOrdersComponent
│          └─ settings      → MerchantSettingsComponent
│
└─ /admin/...                [AdminGuard] (lazy: AdminModule)
      ├─ login              → AdminLoginComponent
      ├─ dashboard          → AdminDashboardComponent
      └─ merchants/:slug    → AdminMerchantDetailComponent
```

### Role-Based Access Matrix

| Route | Customer | Merchant Owner | Admin |
|-------|----------|---------------|-------|
| `/m/:slug/login` | ✅ | ✅ | ✅ |
| `/m/:slug/shop` | ✅ | ✅ | ✅ |
| `/m/:slug/reviews` | ✅ | ✅ | ✅ |
| `/m/:slug/orders` | ✅ | ✅ | ✅ |
| `/m/:slug/manage` | ❌ → shop | ✅ (own only) | ✅ (any) |
| `/admin/dashboard` | ❌ | ❌ | ✅ |

---

## Interceptor Chain

```
Outgoing Request:
  HttpClient → LoggingInterceptor → AuthInterceptor → LoadingInterceptor → Server
                (start timer)       (attach Bearer token)  (increment counter)

Incoming Response:
  Server → LoadingInterceptor → AuthInterceptor → LoggingInterceptor → Component
           (decrement counter)  (catch 401 → logout) (log elapsed time)
```

---

## Luhn Algorithm (Card Validation)

```typescript
private luhnCheck(digits: string): boolean {
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) { n -= 9; }
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}
```

## Expiry Date Auto-Format

```typescript
onExpiryInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  let digits = input.value.replace(/\D/g, '').substring(0, 4);
  if (digits.length >= 2) {
    let month = parseInt(digits.substring(0, 2), 10);
    if (month > 12) month = 12;
    if (month < 1) month = 1;
    digits = month.toString().padStart(2, '0') + digits.substring(2);
  }
  let formatted = digits;
  if (digits.length > 2) {
    formatted = digits.substring(0, 2) + '/' + digits.substring(2);
  }
}
```

## Card Type Detection Rules

| Card | Prefix | Length | CVV Label | CVV Digits | Grouping |
|------|--------|--------|-----------|------------|----------|
| Visa | `4` | 16 | CVV | 3 | 4-4-4-4 |
| Mastercard | `51-55`, `22-27` | 16 | CVC | 3 | 4-4-4-4 |
| Amex | `34`, `37` | 15 | CID | 4 | 4-6-5 |
| Discover | `6011`, `65`, `644-649` | 16 | CID | 3 | 4-4-4-4 |
| Diners Club | `300-305`, `36`, `38` | 14 | CVV | 3 | 4-6-4 |
| JCB | `2131`, `1800`, `35` | 16 | CVV | 3 | 4-4-4-4 |

**Test card numbers** (Luhn-valid):
- Visa: `4111 1111 1111 1111`
- Mastercard: `5500 0000 0000 0004`
- Amex: `3400 000000 00009`
- Discover: `6011 0000 0000 0004`
