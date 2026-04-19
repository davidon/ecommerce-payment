# Subscription Cleanup — destroy$ vs takeUntilDestroyed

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
