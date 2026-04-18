# Angular Credit Card Payment App — Copilot Instructions

## Project Overview
Multi-merchant Angular 19 ecommerce platform (health marketplace) with 3 user roles (customer, merchant owner, admin). Features a full payment flow: Login → Shop → Cart → Checkout → Payment → Processing → Confirmation → Order History → Invoice.

## Tech Stack
- Angular 19.2, TypeScript strict mode
- SCSS for styles, `app` prefix for components
- Jasmine + Karma for unit tests
- RxJS for reactive state management (BehaviorSubject, pipe operators)
- No backend — all data is in-memory/localStorage

## Architecture
- **NgModule-based** (not standalone components)
- **Lazy-loaded modules**: Admin, Merchant Portal, Order History
- **Multi-tenant routing**: `/m/:merchantSlug/shop`, `/m/:slug/manage`, `/admin/dashboard`
- **Core/**: Singletons — interceptors (auth, loading, logging), guards, tokens, error handler
- **Shared/**: Reusable components, pipes, directives (declared + exported in SharedModule)
- **Services/**: Injectable services with BehaviorSubject state (auth, cart, loading, orders, payment, reviews)
- **Models/**: TypeScript interfaces for Product, CartItem, OrderConfig, ShippingAddress

## Coding Conventions
- Use `inject()` function for new code; class-based DI is acceptable in existing code
- Prefer functional guards/resolvers (`CanActivateFn`, `ResolveFn`) over class-based
- Use `trackBy` in all `*ngFor` directives
- Reactive Forms preferred over Template-driven Forms
- Observables: always use `async` pipe in templates; `takeUntilDestroyed()` in components
- No `any` type — use proper interfaces from `models/`
- SCSS: use variables for colors/spacing; nest selectors max 3 levels deep
- Component selectors: `app-` prefix (configured in `angular.json`)
- One component/service/pipe per file

## Error Handling
- Global `ErrorHandler` in `core/global-error-handler.ts`
- HTTP errors handled by interceptors (401 → auto-logout)
- Form validation: show errors on blur or submit, not on pristine fields

## Testing
- `ng test` runs Jasmine + Karma
- Test files: `*.spec.ts` next to the source file
- Use `TestBed.configureTestingModule()` for component tests
- Mock services with `jasmine.createSpyObj()`
- Test observable streams with `done` callback or `fakeAsync`/`tick`
