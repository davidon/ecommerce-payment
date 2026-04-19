# AppBootstrapService — provideAppInitializer Flow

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
