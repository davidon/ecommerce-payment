/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Highlight Directive — Custom Attribute Directive
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   A reusable attribute directive that highlights elements on mouse hover.
 *   Applied to cart items and product cards to provide visual feedback.
 *
 * Angular Concepts Demonstrated:
 *   - Q25 (Custom attribute directive):  Created with @Directive decorator,
 *     applied to any element via [appHighlight] selector.
 *   - Q26 / Q98 (@HostListener):  Listens to mouseenter/mouseleave events
 *     on the HOST element (the element the directive is placed on).
 *     No need to add (mouseenter) in the template — the directive handles it.
 *   - Q26 / Q98 (@HostBinding):  Binds directly to host element's style
 *     properties. When the bound property changes, Angular updates the
 *     host element's DOM style automatically.
 *   - Q8 (@Input):  Accepts a configurable highlight colour via @Input(),
 *     with a default fallback. Demonstrates data flowing DOWN to a directive.
 *   - Q27 (exportAs):  Exports the directive instance so templates can
 *     access its properties via a template reference variable:
 *     <div appHighlight #hl="appHighlight">{{ hl.isHighlighted }}</div>
 *
 * Usage in template:
 *   <div appHighlight>Default yellow highlight on hover</div>
 *   <div [appHighlight]="'#e0f2fe'">Custom blue highlight on hover</div>
 *   <div appHighlight #hl="appHighlight">
 *     Highlighted: {{ hl.isHighlighted }}
 *   </div>
 *
 * Architecture:
 *   Declared and exported in SharedModule (Q95) — available to any module
 *   that imports SharedModule.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Directive, Input, HostListener, HostBinding } from '@angular/core';

@Directive({
  selector: '[appHighlight]',
  exportAs: 'appHighlight',  // Q27: allows template ref access to directive instance
  standalone: false,
})
export class HighlightDirective {
  /**
   * Configurable highlight colour — defaults to a light yellow.
   * Bound to the directive's selector attribute:
   *   [appHighlight]="'#e0f2fe'"  →  this.highlightColor = '#e0f2fe'
   *
   * @Input() with the SAME NAME as the selector allows shorthand binding (Q8).
   */
  @Input('appHighlight') highlightColor: string = '';

  /**
   * Tracks whether the element is currently highlighted.
   * Exposed via exportAs (Q27) so templates can read it.
   */
  isHighlighted: boolean = false;

  /**
   * @HostBinding — binds to the host element's style.backgroundColor (Q26, Q98).
   * When this property changes, Angular updates the host element's background.
   * null means "no inline style" (use CSS default).
   */
  @HostBinding('style.backgroundColor')
  backgroundColor: string | null = null;

  /**
   * @HostBinding — binds to the host element's style.transition (Q98).
   * Provides a smooth colour transition on hover.
   */
  @HostBinding('style.transition')
  transition: string = 'background-color 0.2s ease';

  /**
   * @HostListener('mouseenter') — triggered when mouse enters the host element (Q26, Q98).
   * Sets the background colour to the configured highlight colour.
   * No template event binding needed — the directive handles it internally.
   */
  @HostListener('mouseenter')
  onMouseEnter(): void {
    this.backgroundColor = this.highlightColor || '#fef9c3';  // Default: light yellow
    this.isHighlighted = true;
  }

  /**
   * @HostListener('mouseleave') — triggered when mouse leaves the host element (Q26, Q98).
   * Resets the background colour to transparent.
   */
  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.backgroundColor = null;
    this.isHighlighted = false;
  }
}
