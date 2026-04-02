## NutriVita — Cheapest Vitamins, Supplements & OTC Health Products Online

**Date:** April 2, 2026

---

### Overview

A full-featured Angular 19 ecommerce application for selling **cheap vitamins, nutrition supplements, and OTC (over-the-counter) health products**. Demonstrates 160+ Angular concepts through a real payment flow: Login → Shop → Cart → Checkout → Payment → Processing → Confirmation → Order History → Invoice.

**Business focus:** Discount-priced health products — Vitamin D3, Omega-3 Fish Oil, Multivitamins, Probiotics, Zinc + Vitamin C, Magnesium Glycinate — with free shipping on orders over $50.

See [architect-design.md](architect-design.md) for the full project structure, feature→technology matrix, data flow diagrams, and code snippets.

---

### Features

| Category | Feature | Implementation |
|----------|---------|----------------|
| **Payment** | Card type detection | Real-time detection of Visa, Mastercard, Amex, Discover, Diners Club, JCB based on prefix |
| **Payment** | Card number validation | Luhn algorithm + length check per card type |
| **Payment** | Auto-format card number | Spaces inserted automatically (4-4-4-4 for most, 4-6-5 for Amex) |
| **Payment** | Dynamic CVV label | "CVV" (Visa), "CVC" (Mastercard), "CID" (Amex/Discover) with correct max length |
| **Payment** | Expiry auto-format | User types `0225` → auto-formatted to `02/25` |
| **Payment** | Submit de-duplication | exhaustMap prevents double-charge on double-click |
| **Auth** | Login + route protection | BehaviorSubject auth state, class-based CanActivate guard |
| **Auth** | Role-based access | Functional guard with `inject()` reads route data roles |
| **Auth** | Token attachment | AuthInterceptor clones requests with `Bearer` token; origin-allowlisted |
| **Auth** | Auto-logout on 401 | Interceptor watches for 401 and clears auth state |
| **HTTP** | Typed CRUD | HttpClient get/post/patch/delete with generics |
| **HTTP** | Retry with backoff | Exponential retry for 5xx/network errors, skip 4xx |
| **HTTP** | Parallel requests | forkJoin for dashboard-style multi-endpoint loads |
| **HTTP** | Upload with progress | FormData + observe: 'events' + reportProgress |
| **HTTP** | Request cancellation | switchMap auto-cancels previous search requests |
| **Routing** | Lazy loading | OrderHistoryModule loads on demand (separate chunk) |
| **Routing** | Route animations | Fade transitions between pages via animation trigger |
| **Routing** | Resolver | Pre-fetches order data before invoice route activates |
| **Forms** | Dynamic validators | Postal code validators swap based on selected country |
| **Forms** | Async validators | Promo code validation with server-simulated delay |
| **Forms** | FormArray | Dynamic email fields added/removed at runtime |
| **Forms** | Cross-field validation | Group-level validators for related field constraints |
| **Forms** | Custom form control | Star-rating ControlValueAccessor with NG_VALUE_ACCESSOR |
| **UI** | Toast notifications | Dynamic component creation via ViewContainerRef |
| **UI** | Deferred rendering | `@defer (on idle)` for stats section with placeholder |
| **UI** | Content projection | Multi-slot ng-content in product card |
| **UI** | Custom directives | Highlight (attribute) + Unless (structural) |
| **UI** | Custom pipes | Currency format, time-ago (impure), truncate |
| **Perf** | OnPush everywhere | All leaf components use OnPush change detection |
| **Perf** | NgZone optimization | Payment processing runs intervals outside Angular zone |
| **Perf** | trackBy | All *ngFor loops use trackBy for DOM reuse |
| **Testing** | 109 tests | Component, service, directive, pipe, and HTTP tests |
| **DI** | Advanced providers | InjectionToken, useFactory, useExisting, multi: true |
| **DI** | APP_INITIALIZER | Blocks rendering until bootstrap config is loaded |
| **DI** | Global error handler | Custom ErrorHandler with injector-based lazy resolution |
| **Security** | PAN masking | Card number masked before entering app state (PCI-DSS) |
| **Security** | Token origin allowlist | Bearer token sent only to trusted API origins |
| **Security** | Open redirect prevention | returnUrl validated as safe relative path |
| **Security** | Production-safe logging | Query params stripped; errors redacted in prod |
| **Security** | Password complexity | Regex pattern enforces uppercase + lowercase + digit + special |
| **Security** | XSS protection | Angular auto-sanitization; no innerHTML/bypassSecurityTrust usage |
| **SEO** | Meta tags | `<title>`, `<meta description>`, `<meta keywords>` for vitamin/supplement keywords |
| **SEO** | Open Graph / Twitter | `og:title`, `og:description`, `og:image`, `twitter:card` for social sharing |
| **SEO** | JSON-LD structured data | Schema.org `WebSite` + `Organization` + `SearchAction` for rich results |
| **SEO** | Per-route Title/Meta | Angular `Title` + `Meta` services update `<title>` and description on navigation |
| **SEO** | Semantic product data | Vitamin/supplement catalogue with SEO-friendly names, descriptions, categories |

---

### Quick Start

```bash
npm install
ng serve          # http://localhost:4200
ng test           # 109/109 tests pass
ng build          # Produces main bundle + lazy chunk
```

---

### Test Card Numbers (Luhn-valid)

| Card | Number |
|------|--------|
| Visa | `4111 1111 1111 1111` |
| Mastercard | `5500 0000 0000 0004` |
| Amex | `3400 000000 00009` |
| Discover | `6011 0000 0000 0004` |

