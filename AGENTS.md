# Credit Card Payment App — Architecture

## Overview
Multi-Merchant Health Marketplace — a full-featured Angular 19 ecommerce platform demonstrating 160+ Angular concepts through a real payment flow.

## Project Structure
```
src/app/
├── app.module.ts               ← Root NgModule
├── app.component.ts            ← Shell: navigation + router-outlet + route animations
├── app-routing.module.ts       ← Route config (eager + lazy), guards, resolvers
├── core/                       ← Singletons: interceptors, tokens, bootstrap, error handling
├── guards/                     ← Auth, Role, UnsavedChanges guards
├── models/                     ← TypeScript interfaces (Product, CartItem, OrderConfig, Address)
├── services/                   ← Injectable services (auth, cart, loading, orders, payment, reviews, toast)
├── shared/                     ← Reusable components, pipes, directives (SharedModule)
├── login/                      ← Login page with role selection
├── merchant-select/            ← Merchant selection page
├── credit-card-payment/        ← Card input with real-time validation, auto-format, type detection
├── checkout/                   ← Cart review, shipping address, promo codes
├── invoice/                    ← Post-payment invoice with resolver-prefetched data
├── order-history/              ← Lazy-loaded order list with stats (scan, shareReplay)
├── reviews/                    ← Product review system with BehaviorSubject store
├── merchant-portal/            ← Lazy-loaded merchant management portal
└── admin/                      ← Lazy-loaded admin dashboard (manage merchants)
```

## Key Patterns
- **Interceptor chain**: auth.interceptor → loading.interceptor → logging.interceptor
- **JWT auth**: Token in localStorage, attached by AuthInterceptor, 401 → auto-logout
- **Reactive cart**: CartService with BehaviorSubject, computed totals via pipe+map
- **Route animations**: Angular `trigger()` with slide transitions between pages
- **DI tokens**: InjectionToken + factory providers in `core/di.tokens.ts`
- **Async validators**: PromoCodeService validates codes with timer+switchMap
- **Dynamic components**: ToastService creates components via ViewContainerRef

## Data Flow
```
User Action → Component → Service (BehaviorSubject) → Observable stream
                                    ↓
                          Interceptor chain (JWT, loading, logging)
                                    ↓
                            HTTP / localStorage
```

## 3 User Roles
| Role | Routes | Capabilities |
|------|--------|-------------|
| Customer | `/m/:slug/shop`, `/checkout`, `/payment` | Browse, cart, checkout, pay, order history |
| Merchant Owner | `/m/:slug/manage` | Manage own products, view orders |
| Admin | `/admin/dashboard` | Manage all merchants, view global stats |
