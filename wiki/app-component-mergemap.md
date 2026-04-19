# mergeMap — Flattening Operator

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
