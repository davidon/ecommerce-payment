# App Wiki — Angular Concepts & Patterns

---

# 1. AppBootstrapService — provideAppInitializer Flow

## Overview

`AppBootstrapService.load()` runs **before** Angular renders the app. It's registered via `provideAppInitializer()` in `app.module.ts`. Angular blocks the initial render until the returned Promise resolves.

## Full Chain

```
provideAppInitializer(() => inject(AppBootstrapService).load())
                              │
                              ▼
load() returns Promise<void>
  ├── Creates BootstrapConfig { apiUrl, releaseChannel, loadedAt }
  ├── configSubject.next(config)   ← BehaviorSubject stores the value
  └── resolve()                    ← Promise completes
                              │
                              ▼
Angular sees Promise resolved → proceeds to bootstrap
                              │
                              ▼
AppComponent renders → template subscribes via async pipe
```

## How config$ Reaches the Template

```
configSubject.next(config)                          ← BehaviorSubject in service
         │
config$ = configSubject.asObservable()              ← exposed Observable (read-only)
         │
bootstrapConfig$ = this.bootstrapService.config$    ← alias in AppComponent
         │
bootstrapConfig$ | async as cfg                     ← template subscribes & unwraps
         │
cfg.apiUrl, cfg.releaseChannel, cfg.loadedAt        ← used in template
```

- `configSubject` is a `BehaviorSubject<BootstrapConfig | null>` — starts as `null`.
- `.next(config)` **stores** the value and **emits** it to all current subscribers.
- `config$` is `.asObservable()` — hides `.next()` so consumers can only read.
- `bootstrapConfig$` in `AppComponent` is just a local alias (same Observable reference).
- `BehaviorSubject` **replays the last emitted value** to late subscribers — a plain `Subject` would not.

## The async Pipe

The `| async` pipe in `*ngIf="bootstrapConfig$ | async as cfg"` does three things:

1. **Subscribes** to the Observable when the component renders
2. **Unwraps** the emitted value and assigns it to `cfg`
3. **Unsubscribes** when the component is destroyed (prevents memory leaks)

Without async pipe (manual approach — more code, must clean up yourself):

```typescript
cfg: BootstrapConfig | null = null;

ngOnInit() {
  this.bootstrapService.config$.subscribe(config => {
    this.cfg = config;
  });
}

ngOnDestroy() {
  // must unsubscribe manually or it leaks
}
```

With async pipe:

```html
<div *ngIf="bootstrapConfig$ | async as cfg">
  {{ cfg.apiUrl }}
</div>
```

## Key Points

- If `load()` never resolved, the app would hang forever — Angular blocks rendering until all app initializers complete.
- `provideAppInitializer()` is the Angular 19+ replacement for the deprecated `APP_INITIALIZER` token.
- Any component/service can inject `AppBootstrapService` and subscribe to `config$` to read the bootstrap config at any time.

---

# 2. Route Animations — How [@routeAnimation] Works

## The @ Prefix in Templates

`[@...]` is Angular's **animation binding syntax** — exclusively for animations, nothing else.

| Syntax | Context | Purpose |
|---|---|---|
| `[@trigger]` | Template | Animation binding (only this) |
| `@Component()` | TypeScript | Decorator (class metadata) |
| `@Input()` | TypeScript | Decorator (property metadata) |
| `@if`, `@for`, `@switch` | Template (Angular 17+) | New control flow syntax |

Without `@`, Angular would try to set a DOM property called `routeAnimation`, which doesn't exist.

## The Full Flow

```
1. Routes define: data: { animation: 'shop' }

2. Template binding:
   <div [@routeAnimation]="getRouteAnimationData(routeOutlet)">

3. getRouteAnimationData(outlet) reads:
   outlet.activatedRouteData['animation']  → returns e.g. 'shop'

4. User clicks "Reviews" → router navigates

5. Angular detects [@routeAnimation] value changed: 'shop' → 'reviews'

6. Matches transition('* <=> *') inside trigger('routeAnimation', [...])

7. Runs the animation steps (crossfade)
```

## How the State Value Is Used

The string (`'shop'`, `'reviews'`, etc.) is just a **state label**. Angular doesn't look it up by name inside the trigger — it only cares **whether the value changed** and **which transition pattern matches**.

```typescript
trigger('routeAnimation', [
  // Specific transitions (if they existed):
  // transition('login => shop', [ slideLeft ]),
  // transition('shop => login', [ slideRight ]),

  // Catch-all — matches any state change:
  transition('* <=> *', [...])    // 'shop' → 'reviews' ✓, 'reviews' → 'orders' ✓
]);
```

If the value **doesn't change** (navigating to the same route), no transition fires. That's why each route needs a **unique** animation string.

## Without getRouteAnimationData()

Angular has **no state value to compare**:

```html
<div [@routeAnimation]>                     ← always undefined, never changes → no animation
<div [@routeAnimation]="'login'">           ← always 'login', never changes → no animation
<div [@routeAnimation]="getRouteAnimationData(outlet)">  ← changes per route → animation fires ✅
```

The function is the **bridge** between the router and the animation trigger. It doesn't cause the animation — it **reports** the current route's state label.

## && Returns the Value, Not a Boolean

```typescript
getRouteAnimationData(outlet: RouterOutlet) {
  return outlet && outlet.activatedRouteData && outlet.activatedRouteData['animation'];
}
```

JavaScript `&&` returns the **last truthy value** or the **first falsy value** — not `true`/`false`:

```typescript
outlet && outlet.activatedRouteData && outlet.activatedRouteData['animation']
// → returns 'shop' (the string), not true

// If outlet is null:
null && ...   // → returns null (stops at first falsy)
```

## Animation Steps

```
transition('* <=> *', [

  // Step 1 — SETUP (instant, before animation starts):
  query(':enter, :leave', [
    style({ position: 'absolute', top: 0, left: 0, width: '100%' })
  ])
  // position: absolute so both components overlap during crossfade

  // Step 2 — ANIMATE (group = parallel):
  group([
    query(':leave', [
      animate('200ms ease-out', style({ opacity: 0 }))     // fade out old page
    ]),
    query(':enter', [
      style({ opacity: 0 }),                                // start invisible
      animate('300ms 100ms ease-in', style({ opacity: 1 })) // fade in new page
    ]),
  ])
])
```

### Why Step 1 Is Outside group()

`style()` is instant but `group()` starts everything at the same time. If the positioning were inside `group()`, there's a risk of a **1-frame layout jump** — the fade might render before `position: absolute` is applied.

### group() vs Sequential

```typescript
// WITHOUT group — sequential (total: 500ms)
query(':leave', [animate('200ms', ...)])    // 0-200ms
query(':enter', [animate('300ms', ...)])    // 200-500ms

// WITH group — parallel (total: 300ms)
group([
  query(':leave', [animate('200ms', ...)])  // 0-200ms
  query(':enter', [animate('300ms', ...)])  // 0-300ms (same time)
])
```

`group()` is from `@angular/animations` — only for animations. Unrelated to `FormGroup` (reactive forms) or `Object.groupBy()` (ES2024).

## Route Animation Keys

| Route | `data.animation` |
|---|---|
| `/` (shop) | `'shop'` |
| `/reviews` | `'reviews'` |
| `/orders` | `'orders'` |
| `/invoice/:id` | `'invoice'` |
| merchant login | `'login'` |
| merchant manage | `'manage'` |
| admin | `'admin'` |

---

# 3. Subscription Cleanup — destroy$ vs takeUntilDestroyed

## The Problem

Observables that never complete (like `router.events`) keep their subscriptions alive forever. If a component is destroyed but the subscription remains, it's a **memory leak** — the callback still runs on events, referencing a dead component.

## Old Pattern: Manual destroy$ + takeUntil (pre-Angular 16)

```typescript
export class AppComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  ngOnInit() {
    this.router.events.pipe(
      takeUntil(this.destroy$)       // ← stop when destroy$ emits
    ).subscribe(event => { ... });
  }

  ngOnDestroy() {
    this.destroy$.next();            // ← emit signal (value doesn't matter, it's void)
    this.destroy$.complete();        // ← close Subject, cleanup
  }
}
```

### How it works

`destroy$` is just a **signal**. It doesn't "do" anything by itself — the magic is in `takeUntil()`:

```
Component alive:
  router.events  ──emit──emit──emit──►  subscribe handles each event
  destroy$       ──(silent)──

Component destroyed (ngOnDestroy called):
  destroy$.next()  ──emit void──►  takeUntil sees it
                                      ↓
                              unsubscribes from router.events
                              (no more events, no memory leak)
  destroy$.complete()         ← cleanup the Subject itself
```

- `Subject<void>` — the `void` means the emitted value is irrelevant. `takeUntil` only cares **that** something was emitted, not **what**.
- Every `.pipe(takeUntil(this.destroy$))` in the component is unsubscribed by the same single `next()` call.

## New Pattern: takeUntilDestroyed (Angular 16+)

```typescript
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

export class AppComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.router.events.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => { ... });
  }
  // No ngOnDestroy needed — Angular handles it automatically
}
```

### Why pass `this.destroyRef`?

`takeUntilDestroyed()` with **no arguments** auto-detects the injection context — but only works inside a constructor or field initializer:

```typescript
// ✅ No argument needed — in constructor (injection context available)
constructor() {
  this.router.events.pipe(takeUntilDestroyed()).subscribe(...);
}

// ❌ Error — ngOnInit is NOT an injection context
ngOnInit() {
  this.router.events.pipe(takeUntilDestroyed()).subscribe(...);  // throws!
}

// ✅ Pass DestroyRef explicitly — works anywhere
ngOnInit() {
  this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...);
}
```

`DestroyRef` is Angular's built-in token that knows when the component is destroyed. `inject(DestroyRef)` in a field initializer captures it, then you pass it to `takeUntilDestroyed()` in `ngOnInit()`.

## Comparison

| | Old (manual) | New (Angular 16+) |
|---|---|---|
| Imports | `Subject`, `takeUntil` | `DestroyRef`, `takeUntilDestroyed` |
| Boilerplate | `destroy$` field + `ngOnDestroy()` | `destroyRef` field only |
| Risk | Forget `ngOnDestroy` → leak | Automatic cleanup |
| Works in ngOnInit | ✅ with `takeUntil(this.destroy$)` | ✅ with `takeUntilDestroyed(this.destroyRef)` |
| Works in constructor | ✅ | ✅ with no argument |

---

# 4. mergeMap — Flattening Operator

## The Problem

When an operator returns an **Observable inside an Observable**, you get a nested structure that's unusable without subscribing twice:

```typescript
// route.data is Observable<Data>, not plain Data
map(route => route.data)
// Result: Observable<Observable<Data>>  ← nested, must subscribe twice
```

## mergeMap = map + subscribe + flatten

```typescript
mergeMap(route => route.data)
// Result: Observable<Data>  ← flat, one subscribe is enough
```

It does three things:
1. **Maps** the value to a new Observable (like `map`)
2. **Subscribes** to the inner Observable automatically
3. **Flattens** — emits the inner Observable's values as if they came from the outer stream

## Example in AppComponent

```typescript
this.router.events.pipe(
  filter(e => e instanceof NavigationEnd),     // Observable<NavigationEnd>
  map(() => this.activatedRoute),              // Observable<ActivatedRoute>
  map(route => {                               // walk to deepest child
    while (route.firstChild) { route = route.firstChild; }
    return route;                              // Observable<ActivatedRoute>
  }),
  mergeMap(route => route.data),               // Observable<Data>  ← flattened!
).subscribe(data => {
  // data is { seo: { title: '...', description: '...' } }
});
```

Without `mergeMap`, the last step would be:
```typescript
map(route => route.data)  // Observable<Observable<Data>> — unusable
```

## The Three Flattening Operators

| Operator | When new inner Observable arrives | Use case |
|---|---|---|
| `mergeMap` | Subscribe to all, run in **parallel** | `route.data` (emits once, no conflicts) |
| `switchMap` | **Cancel** previous, keep only latest | HTTP requests (cancel stale) |
| `concatMap` | **Queue**, run one at a time in order | Sequential writes, ordered operations |

### switchMap — Most Common for HTTP

```typescript
// User types in search box → cancel previous request, keep latest
searchInput$.pipe(
  switchMap(query => this.http.get(`/api/search?q=${query}`))
  // typing "abc": cancels /search?q=a, cancels /search?q=ab, keeps /search?q=abc
)
```

### concatMap — Ordered Sequential

```typescript
// Process items one at a time, in order
items$.pipe(
  concatMap(item => this.http.post('/api/save', item))
  // waits for item 1 to finish before starting item 2
)
```

### mergeMap — Parallel (All at Once)

```typescript
// Upload multiple files simultaneously
files$.pipe(
  mergeMap(file => this.http.post('/api/upload', file))
  // all uploads run at the same time, results arrive in any order
)
```

## Why mergeMap Here (Not switchMap)?

`route.data` emits **once and completes** immediately — there's nothing to cancel. `mergeMap`, `switchMap`, and `concatMap` all produce the same result when the inner Observable completes instantly. `mergeMap` is the simplest choice.

For HTTP requests, prefer `switchMap` — if the user navigates again before the response arrives, the stale request is cancelled.

## map vs mergeMap Decision

```
Does the callback return a plain value?     → use map()
Does the callback return an Observable?     → use mergeMap/switchMap/concatMap
```
