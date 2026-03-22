/**
 * ═══════════════════════════════════════════════════════════════════
 * Unless Directive — Custom structural directive (opposite of *ngIf)
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q107 (custom structural directive):  Modifies the DOM layout by
 *       adding/removing elements. Uses TemplateRef + ViewContainerRef.
 *       The * prefix is syntactic sugar for <ng-template>.
 *
 * Usage: <div *appUnless="isLoggedIn">Please log in</div>
 *        Shows the content when the condition is FALSE.
 */

import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';

@Directive({
  selector: '[appUnless]',
  standalone: false,
})
export class UnlessDirective {
  private hasView = false;

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
  ) {}

  @Input() set appUnless(condition: boolean) {
    if (!condition && !this.hasView) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.hasView = true;
    } else if (condition && this.hasView) {
      this.viewContainer.clear();
      this.hasView = false;
    }
  }
}
