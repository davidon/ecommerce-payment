/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Shared Module
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Groups commonly used components, directives, and pipes into a single
 *   importable module. Any feature module that imports SharedModule gets
 *   access to all shared declarations without repeating imports.
 *
 * Angular Concepts Demonstrated:
 *   - Q94 (declarations, imports, providers, exports):
 *       declarations — components/directives/pipes OWNED by this module
 *       imports      — other modules whose exports this module needs
 *       exports      — items this module SHARES with importers
 *       providers    — services scoped to this module (none here — we use
 *                      providedIn: 'root' for singleton services, Q31)
 *   - Q95 (SharedModule pattern):  Re-exports CommonModule, FormsModule,
 *     ReactiveFormsModule so feature modules only need one import line.
 *   - Q99 (forRoot/forChild):  SharedModule does NOT use forRoot because
 *     it doesn't provide singleton services. If it did, we'd use the
 *     forRoot pattern to prevent duplicate service instances.
 *
 * Usage:
 *   @NgModule({
 *     imports: [SharedModule],  // gets CurrencyFormatPipe, HighlightDirective,
 *   })                          //   StepNavigatorComponent, CommonModule, etc.
 *   export class FeatureModule {}
 *
 * Rule: A component/directive/pipe can only be declared in ONE module.
 *   If multiple modules need it, declare it here and import SharedModule.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// Shared declarations — owned by this module, exported for use elsewhere
import { CurrencyFormatPipe } from './pipes/currency-format.pipe';
import { HighlightDirective } from './directives/highlight.directive';
import { StepNavigatorComponent } from './components/step-navigator/step-navigator.component';

@NgModule({
  /**
   * declarations — Components, Directives, and Pipes OWNED by SharedModule (Q94).
   * These items can ONLY be declared in one module. Other modules access them
   * by importing SharedModule (because we list them in exports below).
   */
  declarations: [
    CurrencyFormatPipe,         // Custom pipe: {{ value | currencyFormat }} (Q17)
    HighlightDirective,         // Attribute directive: [appHighlight] (Q25)
    StepNavigatorComponent,     // Back/Forward navigation wrapper (Q6 ng-content)
  ],

  /**
   * imports — Other modules whose exports SharedModule itself needs (Q94).
   * CommonModule provides *ngIf, *ngFor, ngClass, ngStyle, pipes, etc.
   */
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
  ],

  /**
   * exports — Items this module SHARES with any module that imports SharedModule (Q94).
   * Re-exporting CommonModule, FormsModule, ReactiveFormsModule means importing
   * modules don't need to import those separately — convenience re-export (Q95).
   */
  exports: [
    // Re-export Angular common modules (Q95 convenience)
    CommonModule,
    FormsModule,
    ReactiveFormsModule,

    // Export shared declarations so importers can use them in templates
    CurrencyFormatPipe,
    HighlightDirective,
    StepNavigatorComponent,
  ],
})
export class SharedModule {}
