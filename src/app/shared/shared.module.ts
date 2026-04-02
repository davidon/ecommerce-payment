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
 * --- Q94: declarations, imports, providers, exports ---
 * CONCEPT:
 *   declarations - Components/directives/pipes OWNED by this module.
 *                  Each can only be declared in ONE module.
 *   imports      - Other modules whose exports this module needs internally.
 *   exports      - Items this module SHARES with any module that imports it.
 *   providers    - Services scoped to this module (none here - we use
 *                  providedIn: 'root' for singleton services, Q128).
 *
 * --- Q95: SharedModule Pattern ---
 * CONCEPT:
 *   SharedModule groups commonly used components, directives, and pipes
 *   into a single importable module. Instead of every feature module
 *   importing CommonModule + FormsModule + declaring shared pipes separately,
 *   they just import SharedModule and get everything.
 *
 * COMPARISON - With SharedModule vs Without:
 *   WITH SharedModule:
 *     @NgModule({ imports: [SharedModule] })  // 1 import line
 *     -> Gets CurrencyFormatPipe, TimeAgoPipe, TruncatePipe,
 *        HighlightDirective, UnlessDirective, CommonModule, FormsModule, etc.
 *
 *   WITHOUT SharedModule:
 *     @NgModule({
 *       imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
 *       declarations: [CurrencyFormatPipe, TimeAgoPipe, ...]  // ERROR! Can't double-declare
 *     })
 *     -> Must repeat imports everywhere, and pipes/directives can only be
 *        declared ONCE, so you'd need a SharedModule anyway.
 *
 * --- Q99: forRoot/forChild ---
 * CONCEPT:
 *   If SharedModule provided singleton services, importing it in multiple
 *   modules would create DUPLICATE service instances. The forRoot/forChild
 *   pattern solves this:
 *     SharedModule.forRoot()  -> Returns module WITH providers (import once in root)
 *     SharedModule.forChild() -> Returns module WITHOUT providers (import in features)
 * HERE: SharedModule does NOT provide services, so forRoot/forChild is not needed.
 *       All our services use providedIn: 'root' instead (Q128).
 *
 * Rule: A component/directive/pipe can only be declared in ONE module.
 *   If multiple modules need it, declare it here and import SharedModule.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

// Shared declarations — owned by this module, exported for use elsewhere
import { CurrencyFormatPipe } from './pipes/currency-format.pipe';
import { TimeAgoPipe } from './pipes/time-ago.pipe';
import { TruncatePipe } from './pipes/truncate.pipe';
import { HighlightDirective } from './directives/highlight.directive';
import { UnlessDirective } from './directives/unless.directive';
import { StepNavigatorComponent } from './components/step-navigator/step-navigator.component';
import { NavigationComponent } from './components/navigation/navigation.component';

// Q2 / Q5 / Q6 / Q9: ProductCardComponent — reusable product display card
import { ProductCardComponent } from './components/product-card/product-card.component';

// Q8: ToastComponent — instantiated dynamically by ToastService.createComponent()
import { ToastComponent } from './components/toast/toast.component';

// Q1: PromoCountdownComponent — standalone component; imported here (not declared)
// so NgModule-based templates can use <app-promo-countdown>
import { PromoCountdownComponent } from './components/promo-countdown/promo-countdown.component';
import { StarRatingControlComponent } from './components/star-rating-control/star-rating-control.component';

@NgModule({
  /**
   * Q94 (declarations):
   *   Components, Directives, and Pipes OWNED by SharedModule.
   *   These items can ONLY be declared in one module. Other modules access them
   *   by importing SharedModule (because we list them in exports below).
   *
   *   Rule: If you declare a component here, you CANNOT declare it in
   *   any other module. Doing so causes a compile error. This ensures
   *   each component has exactly one owning module.
   */
  declarations: [
    CurrencyFormatPipe,         // Custom pipe: {{ value | currencyFormat }} (Q17)
    TimeAgoPipe,                // Q135: Impure pipe - recalculates every CD cycle
                                // {{ date | timeAgo }} shows "5 minutes ago"
    TruncatePipe,               // Q136: Pure pipe with multiple args
                                // {{ text | truncate:30:'...' }}
    HighlightDirective,         // Q25: Attribute directive - [appHighlight]="'yellow'"
                                // Changes host element background color
    UnlessDirective,            // Q107: Structural directive - *appUnless="condition"
                                // Opposite of *ngIf: renders when condition is FALSE
    StepNavigatorComponent,     // Q6: Uses <ng-content> for content projection
    NavigationComponent,        // Q142/Q143: App header with routerLink + routerLinkActive
    ProductCardComponent,       // Q2/Q5/Q6/Q9: Reusable product card with content projection
    ToastComponent,             // Q8: Dynamic component created by ToastService
    StarRatingControlComponent, // Q131: ControlValueAccessor custom form control
  ],

  /**
   * Q94 (imports):
   *   Other modules whose exports SharedModule itself needs.
   *
   *   CommonModule directives + pipes used in templates:
   *     <div *ngIf="show">              <!-- structural directive -->
   *     <li *ngFor="let x of items">    <!-- iteration -->
   *     <p [ngClass]="{'active': on}">  <!-- class binding -->
   *     {{ price | currency:'USD' }}     <!-- built-in pipe -->
   *
   *   FormsModule provides ngModel for template-driven forms.
   *   ReactiveFormsModule provides formGroup, formControlName for reactive forms.
   *   RouterModule provides routerLink, routerLinkActive for NavigationComponent.
   */
  imports: [
    CommonModule,               // *ngIf, *ngFor, ngClass, AsyncPipe, etc.
    FormsModule,                // ngModel (template-driven forms)
    ReactiveFormsModule,        // formGroup, formControlName (reactive forms)
    RouterModule,               // routerLink, routerLinkActive (for nav component)
    PromoCountdownComponent,    // Q1: standalone component — imported (not declared)
  ],

  /**
   * Q94 (exports) + Q95 (SharedModule convenience re-export):
   *   Items this module SHARES with any module that imports SharedModule.
   *
   *   Why re-export CommonModule, FormsModule, ReactiveFormsModule, RouterModule?
   *   -> So importing modules don't need to import those separately.
   *   -> Instead of:
   *        imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule]
   *      You just need:
   *        imports: [SharedModule]
   *      This is the "convenience re-export" pattern (Q95).
   *
   *   We also export all our shared declarations (pipes, directives, components)
   *   so any module that imports SharedModule can use them in its templates.
   */
  exports: [
    // Re-export Angular common modules (Q95 convenience re-export)
    CommonModule,               // *ngIf, *ngFor, etc. available in importer's templates
    FormsModule,                // ngModel available in importer's templates
    ReactiveFormsModule,        // formGroup available in importer's templates
    RouterModule,               // routerLink available in importer's templates

    // Export shared declarations so importers can use them in templates
    CurrencyFormatPipe,         // {{ price | currencyFormat }}
    TimeAgoPipe,                // {{ date | timeAgo }}
    TruncatePipe,               // {{ text | truncate:30 }}
    HighlightDirective,         // [appHighlight]="color"
    UnlessDirective,            // *appUnless="condition"
    StepNavigatorComponent,     // <step-navigator> with ng-content
    NavigationComponent,        // <app-navigation> sticky nav bar
    ProductCardComponent,       // <app-product-card> reusable card (Q2/Q5/Q6/Q9)
    ToastComponent,             // Q8: exported so AppModule can use it in createComponent()
    PromoCountdownComponent,    // Q1: standalone — re-export so importers get it
    StarRatingControlComponent, // Q131: <app-star-rating-control formControlName="rating">
  ],
})
export class SharedModule {}
