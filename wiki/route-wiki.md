# Route Wiki — Route Animations & Related Patterns

---

# 1. Route Animations — How [@routeAnimation] Works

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
