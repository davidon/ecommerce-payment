/**
 * ═══════════════════════════════════════════════════════════════════
 * Unless Directive — Custom structural directive (opposite of *ngIf)
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q107: Custom Structural Directive ───
 *
 *   CONCEPT:
 *     Angular has two kinds of directives:
 *       ATTRIBUTE directives — Change the appearance or behaviour of an
 *         existing element. Example: [appHighlight], [ngClass], [ngStyle].
 *         They DON'T add/remove DOM elements.
 *       STRUCTURAL directives — Change the DOM LAYOUT by adding, removing,
 *         or manipulating elements. Example: *ngIf, *ngFor, *ngSwitch.
 *         They use the * prefix which is syntactic sugar.
 *
 *   THE * PREFIX SUGAR:
 *     When you write:
 *       <div *appUnless="isLoggedIn">Please log in</div>
 *     Angular internally desugars it to:
 *       <ng-template [appUnless]="isLoggedIn">
 *         <div>Please log in</div>
 *       </ng-template>
 *     The * prefix wraps the host element in an <ng-template> automatically.
 *     This is why structural directives need TemplateRef — to access that template.
 *
 *   KEY BUILDING BLOCKS:
 *
 *     TemplateRef<any>:
 *       A reference to the <ng-template> that contains the content.
 *       Think of it as a "blueprint" for the DOM elements to create.
 *       The template is NOT rendered by default — you must explicitly
 *       create an "embedded view" from it.
 *
 *     ViewContainerRef:
 *       A container that can host views. Points to the location in the DOM
 *       where the template should be inserted. Provides methods:
 *         createEmbeddedView(template) — creates and inserts the template's DOM
 *         clear()                      — removes all views from this container
 *
 *   *appUnless vs *ngIf:
 *     *ngIf="condition"      — shows when condition is TRUE,  hides when FALSE
 *     *appUnless="condition" — shows when condition is FALSE, hides when TRUE
 *     They are logical inverses. *appUnless is equivalent to *ngIf="!condition"
 *     but demonstrates how to build a structural directive from scratch.
 *
 *   WITHOUT this directive:
 *     You'd write: *ngIf="!showReviewForm" — the ! negation is easy to miss
 *     and reads less naturally. *appUnless="showReviewForm" reads more clearly:
 *     "unless the review form is showing, display this button."
 *
 *   WHY TRACK hasView:
 *     Without the hasView flag, calling createEmbeddedView() multiple times
 *     when condition stays false would create DUPLICATE DOM elements.
 *     The flag ensures we only create the view ONCE and only clear it ONCE.
 *
 * Usage:
 *   <button *appUnless="showReviewForm" (click)="showReviewForm = true">
 *     ✏️ Write a Review
 *   </button>
 *   Shows the button when showReviewForm is false. Hides it when true.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';

@Directive({
  /**
   * selector: '[appUnless]' — matches any element with the appUnless attribute.
   * Angular's convention: custom directives use a prefix ("app") to avoid
   * collision with built-in HTML attributes or third-party directives.
   */
  selector: '[appUnless]',
  standalone: false,   // Part of SharedModule (NgModule-based)
})
export class UnlessDirective {
  /**
   * Tracks whether the template view is currently inserted in the DOM.
   * Prevents duplicate createEmbeddedView() calls (which would create
   * multiple copies of the content) and unnecessary clear() calls.
   */
  private hasView = false;

  /**
   * TemplateRef — the <ng-template> containing the host element's content.
   *   Angular automatically creates this from the * desugaring.
   *
   * ViewContainerRef — the anchor point in the DOM where the template
   *   will be inserted. Angular replaces the <ng-template> with a comment
   *   node as the anchor, and createEmbeddedView inserts DOM after it.
   *
   * Both are injected via DI — Angular provides them automatically for
   * directives that use the * structural syntax.
   */
  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
  ) {}

  /**
   * @Input() set appUnless(condition) — an INPUT SETTER.
   *
   * WHY a setter instead of a plain @Input() property?
   *   A plain property (@Input() appUnless: boolean) would store the value
   *   but NOT react to changes. A setter runs code every time the value
   *   changes — we need this to add/remove the view dynamically.
   *
   * The setter name MUST match the directive's selector: 'appUnless'.
   * When Angular sees *appUnless="showReviewForm", it calls:
   *   directive.appUnless = showReviewForm;
   * which triggers this setter.
   *
   * Logic:
   *   condition is FALSE + view not created → CREATE the view (show content)
   *   condition is TRUE  + view exists      → CLEAR the view (hide content)
   *   Otherwise                             → do nothing (avoid duplicates)
   */
  @Input() set appUnless(condition: boolean) {
    if (!condition && !this.hasView) {
      // Condition is false → SHOW the content
      // createEmbeddedView() stamps out the template into the DOM
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.hasView = true;
    } else if (condition && this.hasView) {
      // Condition is true → HIDE the content
      // clear() removes ALL views from this container
      this.viewContainer.clear();
      this.hasView = false;
    }
  }
}
