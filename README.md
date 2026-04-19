## Multi-Merchant Health Marketplace — Vitamins, Supplements & OTC Products

**Date:** April 3, 2026

---

### Overview

A full-featured **multi-merchant Angular 19 ecommerce platform** with **3 user roles** (customer, merchant owner, admin). Hosts multiple independent shops (NutriVita, FitFuel, HerbalZen) under a single Angular app, each with its own branding, products, login, and checkout. Demonstrates 160+ Angular concepts through a real payment flow: Login → Shop → Cart → Checkout → Payment → Processing → Confirmation → Order History → Invoice.

**Architecture highlights:**
- **Multi-tenant routing:** `/m/:merchantSlug/shop`, `/m/:slug/manage`, `/admin/dashboard`
- **3 user roles:** Customer (shops), Merchant Owner (manages own portal), Admin (manages all merchants)
- **Lazy-loaded portals:** Admin module, Merchant Portal module, Order History module
- **Per-merchant branding:** Each merchant has its own logo, color, product catalogue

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
| **Multi-Merchant** | Merchant selection | Landing page with merchant grid, route-scoped `/m/:slug/...` |
| **Multi-Merchant** | Per-merchant branding | Each merchant has name, logo, color, product catalogue |
| **Multi-Merchant** | Merchant resolver | `merchantResolver` validates slug and sets active merchant before route loads |
| **3 Roles** | Customer (shops) | Default role — browses/buys at `/m/:slug/shop` |
| **3 Roles** | Merchant Owner (manages) | Manages own portal at `/m/:slug/manage` — products CRUD, orders, settings |
| **3 Roles** | Admin (platform) | Manages all merchants at `/admin/dashboard` — add/edit/remove merchants |
| **Merchant Portal** | Dashboard | Stats overview (product count, in-stock, status), quick action links |
| **Merchant Portal** | Product management | Full CRUD: add, edit, toggle stock, remove products |
| **Merchant Portal** | Order management | View customer orders, update order status (pending/shipped/delivered) |
| **Merchant Portal** | Settings | Edit branding: name, description, logo emoji, primary color, active toggle |
| **Admin Portal** | Merchant CRUD | Add new merchants, edit details, toggle active status |
| **Admin Portal** | Owner assignment | Each merchant linked to an owner username |
| **Auth** | Login + route protection | BehaviorSubject auth state, class-based CanActivate guard |
| **Auth** | Role-based access | Functional guard with `inject()` reads route data roles |
| **Auth** | Merchant guard | MerchantGuard verifies merchant ownership for portal access |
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
ng build          # Main bundle + 3 lazy chunks (admin, merchant-portal, order-history)
```

### Demo Credentials

> **No real authentication** — this is a demo app. The password field is not validated beyond an emptiness check. Any non-empty password works (e.g. `123`).

| Role | Username | Password | Redirect | Notes |
|------|----------|----------|----------|-------|
| **Customer** | Any other name (e.g. `alice`, `john`) | Any non-empty string | `/m/:slug/shop` | Browses & buys products |
| **Merchant Owner** | `nutrivita` | Any non-empty string | `/m/nutrivita/manage` | Manages the NutriVita portal |
| **Merchant Owner** | `fitfuel` | Any non-empty string | `/m/fitfuel/manage` | Manages the FitFuel portal |
| **Merchant Owner** | `herbalzen` | Any non-empty string | `/m/herbalzen/manage` | Manages the HerbalZen portal |
| **Admin** | `admin` | Any non-empty string | `/admin/dashboard` | Manages all merchants |

**How roles are assigned:** The username alone determines the role. If the username matches a merchant slug (`nutrivita`, `fitfuel`, `herbalzen`), you get the `merchant` role. If it's `admin`, you get the `admin` role. Anything else → `customer`.

### Route Structure

```
/                              → Merchant selection (landing page)
/m/:merchantSlug/login         → Merchant-specific login
/m/:merchantSlug/shop          → Shop (customer)
/m/:merchantSlug/reviews       → Product reviews
/m/:merchantSlug/orders        → Order history (lazy-loaded)
/m/:merchantSlug/invoice/:id   → Invoice with resolver
/m/:merchantSlug/manage        → Merchant portal: dashboard (lazy-loaded)
/m/:merchantSlug/manage/products  → Merchant portal: product CRUD
/m/:merchantSlug/manage/orders    → Merchant portal: customer orders
/m/:merchantSlug/manage/settings  → Merchant portal: branding settings
/admin/login                   → Admin login
/admin/dashboard               → Admin dashboard (lazy-loaded)
/admin/merchants/:slug         → Admin merchant detail
```

### Sample Merchants

| Merchant | Slug | Logo | Color | Owner |
|----------|------|------|-------|-------|
| NutriVita | `nutrivita` | 💊 | `#4caf50` | `nutrivita` |
| FitFuel | `fitfuel` | 💪 | `#ff5722` | `fitfuel` |
| HerbalZen | `herbalzen` | 🌿 | `#795548` | `herbalzen` |

---

### Test Card Numbers (Luhn-valid)

| Card | Number |
|------|--------|
| Visa | `4111 1111 1111 1111` |
| Mastercard | `5500 0000 0000 0004` |
| Amex | `3400 000000 00009` |
| Discover | `6011 0000 0000 0004` |

