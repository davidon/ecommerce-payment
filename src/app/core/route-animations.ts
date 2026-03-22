/**
 * ═══════════════════════════════════════════════════════════════════
 * Route Animations — Page transition effects
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q143 (route animations):  Uses Angular Animations API with
 *       trigger/transition/query/group/animate to slide pages
 *       in and out during route navigation.
 *
 * Each route config has data: { animation: 'pageName' } which maps
 * to the transition rules below.
 */

import {
  trigger, transition, style, animate,
  query, group,
} from '@angular/animations';

export const routeAnimations = trigger('routeAnimation', [
  // Default: fade in/out for any route transition
  transition('* <=> *', [
    query(':enter, :leave', [
      style({ position: 'absolute', top: 0, left: 0, width: '100%' }),
    ], { optional: true }),
    group([
      query(':leave', [
        animate('200ms ease-out', style({ opacity: 0 })),
      ], { optional: true }),
      query(':enter', [
        style({ opacity: 0 }),
        animate('300ms 100ms ease-in', style({ opacity: 1 })),
      ], { optional: true }),
    ]),
  ]),
]);
