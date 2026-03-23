/**
 * ═══════════════════════════════════════════════════════════════════
 * Route Animations — Page transition effects
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q143: Angular Route Animations ───
 *
 *   CONCEPT:
 *     Angular Animations API allows you to animate route transitions —
 *     when the user navigates from one route to another, the old component
 *     fades/slides out and the new one fades/slides in.
 *
 *   REQUIREMENTS (3 things needed):
 *     1. BrowserAnimationsModule imported in AppModule
 *        (without this, all animations are silently ignored)
 *     2. An animation trigger defined here (routeAnimations)
 *     3. The trigger bound to a container div in app.component.html:
 *        <div [@routeAnimation]="getRouteAnimationData(outlet)">
 *          <router-outlet #outlet="outlet"></router-outlet>
 *        </div>
 *
 *   HOW IT WORKS:
 *     Each route has: data: { animation: 'login' }
 *     When the route changes, Angular reads the new data.animation value.
 *     The [@routeAnimation] binding changes from e.g. 'login' to 'shop'.
 *     This triggers the transition rule that matches: transition('* <=> *').
 *     Angular then runs the query/group/animate instructions below.
 *
 *   KEY ANIMATION BUILDING BLOCKS:
 *
 *     trigger('name', [...]):
 *       Defines a named animation trigger. Bound in template as [@name].
 *       Contains state definitions and transition rules.
 *
 *     transition('stateA => stateB', [...]):
 *       Defines WHEN this animation runs. Common patterns:
 *         'void => *'   — element enters the DOM (:enter shorthand)
 *         '* => void'   — element leaves the DOM (:leave shorthand)
 *         '* <=> *'     — any state change in either direction (catch-all)
 *         'A => B'      — specific state to specific state
 *
 *     query(':enter') and query(':leave'):
 *       Select the ENTERING component (new route) and LEAVING component
 *       (old route) inside the router-outlet. These are special Angular
 *       animation selectors that work with route transitions.
 *       { optional: true } — don't error if :enter or :leave doesn't exist
 *       (e.g., on first load there's no :leave; on app exit there's no :enter)
 *
 *     group([...]):
 *       Runs multiple animations IN PARALLEL (simultaneously).
 *       Here the leave animation and enter animation run at the same time —
 *       the old page fades out WHILE the new page fades in.
 *       Without group(), animations would run sequentially.
 *
 *     style({ ... }):
 *       Sets CSS properties immediately (no transition). Used to set the
 *       initial state before animate() runs.
 *
 *     animate('200ms ease-out', style({ ... })):
 *       Transitions FROM the current style TO the target style over 200ms.
 *       'ease-out' — timing function: starts fast, slows down at end.
 *       'ease-in'  — timing function: starts slow, speeds up.
 *       '300ms 100ms ease-in' — 300ms duration, 100ms delay, then ease-in.
 *
 *   WITHOUT Route Animations:
 *     Page transitions are instant — one component disappears and the next
 *     appears immediately. This feels abrupt. The fade effect adds polish
 *     and visual continuity between pages.
 *
 *   ANIMATION MODULE COMPARISON:
 *     BrowserAnimationsModule — Full animations, uses Web Animations API
 *     NoopAnimationsModule    — Disables all animations (useful for testing
 *                                or accessibility mode). Transitions complete
 *                                instantly without visual effects.
 * ═══════════════════════════════════════════════════════════════════
 */

import {
  trigger, transition, style, animate,
  query, group,
} from '@angular/animations';

/**
 * Exported animation trigger — attached to AppComponent via:
 *   @Component({ animations: [routeAnimations] })
 *
 * Bound in app.component.html via:
 *   <div [@routeAnimation]="getRouteAnimationData(routeOutlet)">
 *
 * getRouteAnimationData() reads outlet.activatedRouteData['animation']
 * which comes from the route config: data: { animation: 'shop' }
 */
export const routeAnimations = trigger('routeAnimation', [
  /**
   * '* <=> *' — Catch-all transition: fires for ANY route change.
   *
   * The * wildcard matches ANY animation state. <=> means bidirectional.
   * So 'login' → 'shop', 'shop' → 'orders', etc. all trigger this transition.
   *
   * You could add specific transitions for certain pairs:
   *   transition('login => shop', [...])  — custom slide animation
   *   transition('shop => orders', [...]) — different animation
   * The catch-all handles anything not matched by specific transitions.
   */
  transition('* <=> *', [
    /**
     * Position both entering and leaving components absolutely so they
     * can overlap during the crossfade. Without position: absolute,
     * the leaving component would push the entering component down.
     */
    query(':enter, :leave', [
      style({ position: 'absolute', top: 0, left: 0, width: '100%' }),
    ], { optional: true }),   // optional: true — don't error on first load (no :leave)

    /**
     * group([]) — run fade-out and fade-in simultaneously.
     * Without group, the old page would fully disappear before the new one starts.
     */
    group([
      // :leave — the component being navigated AWAY FROM
      // Fade from opacity 1 (visible) to 0 (invisible) over 200ms
      query(':leave', [
        animate('200ms ease-out', style({ opacity: 0 })),
      ], { optional: true }),

      // :enter — the component being navigated TO
      // Start invisible, wait 100ms (so leave starts first), then fade in over 300ms
      query(':enter', [
        style({ opacity: 0 }),                                    // Start invisible
        animate('300ms 100ms ease-in', style({ opacity: 1 })),   // 100ms delay, then fade in
      ], { optional: true }),
    ]),
  ]),
]);
