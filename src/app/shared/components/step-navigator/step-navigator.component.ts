/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Step Navigator Component — Back/Forward Navigation with Content Projection
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Provides a reusable navigation wrapper with Back/Next buttons and a
 *   step progress indicator. Wraps page content via <ng-content> so each
 *   page component doesn't need to implement its own navigation controls.
 *
 * Angular Concepts Demonstrated:
 *   - Q6 (ng-content / content projection):  The page's actual content is
 *     projected into this component via <ng-content>. This is "transclusion" —
 *     the parent decides WHAT to display, this component decides WHERE.
 *   - Q8 (@Input/@Output):  Receives step config via @Input() (data flows DOWN),
 *     emits navigation events via @Output() (events flow UP).
 *   - Q7 (ng-template with *ngIf;else):  Uses ng-template for conditional
 *     rendering of the next button vs submit button.
 *   - Q14 (ngClass):  Dynamically applies CSS classes to step indicators
 *     based on current/completed/upcoming status.
 *   - Q23 (*ngSwitch):  Not used here but noted as alternative to *ngIf chains.
 *   - Q90 (ngOnChanges):  Reacts to @Input() changes to update step indicator.
 *   - Q19 (*ngIf vs [hidden]):  Uses *ngIf to completely remove back button
 *     from DOM when not applicable (vs [hidden] which only hides visually).
 *
 * Usage:
 *   <app-step-navigator
 *     [currentStepIndex]="1"
 *     [steps]="['Cart', 'Checkout', 'Payment']"
 *     [showBack]="true"
 *     [showNext]="true"
 *     [nextLabel]="'Proceed to Checkout'"
 *     [nextDisabled]="false"
 *     (back)="goBack()"
 *     (next)="goNext()"
 *   >
 *     <!-- Page content projected here via ng-content (Q6) -->
 *     <h2>Your Shopping Cart</h2>
 *     <div>...cart items...</div>
 *   </app-step-navigator>
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
} from '@angular/core';

@Component({
  selector: 'app-step-navigator',
  templateUrl: './step-navigator.component.html',
  styleUrls: ['./step-navigator.component.scss'],
  standalone: false,
  /**
   * Q3 / Q83 / Q84 (OnPush Change Detection):
   * This component only re-renders when:
   *   1. An @Input() reference changes
   *   2. An @Output() event fires
   *   3. The async pipe emits
   * Since all data flows through @Input(), OnPush is safe and performant here.
   */
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepNavigatorComponent implements OnChanges {

  // ─── @Input() — Data flows DOWN from parent (Q8) ─────────────

  /** Labels for each step in the progress indicator (e.g. ['Cart', 'Checkout', 'Payment']) */
  @Input() steps: string[] = [];

  /** Zero-based index of the current step (drives the progress indicator) */
  @Input() currentStepIndex: number = 0;

  /** Whether to show the Back button. False on the first step. (Q19: *ngIf removes from DOM) */
  @Input() showBack: boolean = false;

  /** Whether to show the Next/Submit button */
  @Input() showNext: boolean = true;

  /** Label text for the Next button (e.g. "Proceed to Checkout", "Submit Payment") */
  @Input() nextLabel: string = 'Next';

  /** Whether the Next button is disabled (e.g. form is invalid) */
  @Input() nextDisabled: boolean = false;

  /** Optional label for the Back button */
  @Input() backLabel: string = 'Back';

  // ─── @Output() — Events flow UP to parent (Q8) ───────────────

  /** Emitted when user clicks the Back button. Parent handles actual navigation. */
  @Output() back = new EventEmitter<void>();

  /** Emitted when user clicks the Next button. Parent handles validation + navigation. */
  @Output() next = new EventEmitter<void>();

  /**
   * Q90 (ngOnChanges):
   * Fires whenever any @Input() value changes. Receives a SimpleChanges map
   * with previousValue, currentValue, and firstChange for each changed input.
   *
   * Here we could react to step changes for animation or logging.
   * OnPush components still receive ngOnChanges when inputs change (Q84).
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['currentStepIndex'] && !changes['currentStepIndex'].firstChange) {
      // Step changed — could trigger animation or analytics here
    }
  }

  /** Emit back event — parent component handles navigation logic */
  onBack(): void {
    this.back.emit();
  }

  /** Emit next event — parent component handles validation and navigation */
  onNext(): void {
    this.next.emit();
  }

  /**
   * Determines the CSS class for each step indicator dot.
   * Used with [ngClass] in the template (Q14).
   */
  getStepClass(index: number): Record<string, boolean> {
    return {
      'completed': index < this.currentStepIndex,   // Steps before current
      'active': index === this.currentStepIndex,     // Current step
      'upcoming': index > this.currentStepIndex,     // Steps after current
    };
  }

  /**
   * trackBy function for *ngFor on steps array (Q85).
   * Returns the index as the identity key — prevents DOM re-creation
   * when the steps array reference changes but contents are the same.
   */
  trackByIndex(index: number): number {
    return index;
  }
}
