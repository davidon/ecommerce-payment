/**
 * ═══════════════════════════════════════════════════════════════════
 * Unsaved Changes Guard — Warns when leaving a page with dirty form
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q126: CanDeactivate Guard ───
 *
 *   CONCEPT:
 *     CanDeactivate is a route guard that runs BEFORE the user LEAVES
 *     a route (the opposite of CanActivate, which runs before ENTERING).
 *     It gives the current component a chance to block navigation.
 *
 *   WHEN IT FIRES:
 *     - User clicks a nav link to another route
 *     - User clicks the browser back/forward buttons
 *     - User calls router.navigate() programmatically
 *     In ALL these cases, the router asks: "Can we deactivate this route?"
 *
 *   CanDeactivate vs CanActivate:
 *     SIMILARITIES:
 *       Both are route guards that return boolean | UrlTree | Observable<boolean>
 *       Both are registered in the route config array
 *       Both are Angular services decorated with @Injectable()
 *
 *     DIFFERENCES:
 *       CanActivate   — Runs BEFORE entering a route; checks if the user
 *                        SHOULD be allowed to see the target page.
 *                        Does NOT have access to the current component.
 *       CanDeactivate — Runs BEFORE leaving a route; checks if the user
 *                        SHOULD be allowed to leave the current page.
 *                        HAS access to the current component instance.
 *                        The guard can call methods on the component (like
 *                        canDeactivate()) to ask it if it has unsaved data.
 *
 *   HOW THE COMPONENT CONTRACT WORKS:
 *     1. Define an interface: export interface CanComponentDeactivate
 *     2. The guard is typed: CanDeactivate<CanComponentDeactivate>
 *     3. The component implements the interface: implements CanComponentDeactivate
 *     4. The guard's canDeactivate(component) receives the component instance
 *        and calls component.canDeactivate() — delegating the decision to
 *        the component itself (because only the component knows if its form
 *        is dirty).
 *
 *   WITHOUT CanDeactivate:
 *     If the user fills in a long checkout form but accidentally clicks
 *     a nav link, they would lose all their typed data with no warning.
 *     CanDeactivate adds the "You have unsaved changes" confirmation dialog.
 *
 *   PRODUCTION CONSIDERATIONS:
 *     - Use a custom modal instead of window.confirm() for better UX
 *     - The browser's beforeunload event (page refresh / close tab) is
 *       separate — CanDeactivate doesn't catch that. Add a @HostListener
 *       for 'window:beforeunload' to cover page closes too.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { Observable } from 'rxjs';

/**
 * Interface that guarded components must implement.
 *
 * The component defines the rule: "Can I be deactivated?"
 * Typically: return !this.form.dirty (allow leave if form is clean)
 *            return true             (always allow leave)
 *
 * WHY an interface instead of checking component.form.dirty directly?
 *   - Decouples the guard from any specific component shape
 *   - The same guard works for ANY form component — checkout, reviews, etc.
 *   - Follows Interface Segregation Principle (ISP)
 */
export interface CanComponentDeactivate {
  canDeactivate(): boolean | Observable<boolean>;
}

@Injectable({ providedIn: 'root' })  // Singleton guard — reused for all routes
export class UnsavedChangesGuard implements CanDeactivate<CanComponentDeactivate> {
  /**
   * Called by the Router when navigating AWAY from a route with canDeactivate.
   *
   * @param component — The INSTANCE of the component being left.
   *                     Angular passes this automatically — the guard doesn't
   *                     need to know which component it is, just that it implements
   *                     the CanComponentDeactivate interface.
   *
   * @returns
   *   true  → Allow navigation (form is clean or user confirmed)
   *   false → Block navigation (user chose to stay)
   *
   * Logic:
   *   1. Check if the component has a canDeactivate method (safety check)
   *   2. Call it — if it returns false (form is dirty), show confirm dialog
   *   3. confirm() returns true (user clicks OK → leave) or false (Cancel → stay)
   */
  canDeactivate(component: CanComponentDeactivate): boolean | Observable<boolean> {
    if (component.canDeactivate && !component.canDeactivate()) {
      // component.canDeactivate() returned false → form has unsaved changes
      // Show browser's native confirmation dialog
      return confirm('You have unsaved changes. Leave this page?');
    }
    return true;  // No unsaved changes → allow navigation freely
  }
}
