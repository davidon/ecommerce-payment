/**
 * ═══════════════════════════════════════════════════════════════════
 * Unsaved Changes Guard — Warns when leaving a page with dirty form
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q126 (CanDeactivate):  Prevents accidental navigation away from
 *       pages with unsaved form data. The component implements the
 *       CanComponentDeactivate interface — the guard asks it.
 */

import { Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { Observable } from 'rxjs';

export interface CanComponentDeactivate {
  canDeactivate(): boolean | Observable<boolean>;
}

@Injectable({ providedIn: 'root' })
export class UnsavedChangesGuard implements CanDeactivate<CanComponentDeactivate> {
  canDeactivate(component: CanComponentDeactivate): boolean | Observable<boolean> {
    if (component.canDeactivate && !component.canDeactivate()) {
      return confirm('You have unsaved changes. Leave this page?');
    }
    return true;
  }
}
