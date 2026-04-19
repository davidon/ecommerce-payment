/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Product Card Component
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   A reusable card wrapper for displaying any product in the catalogue.
 *   The parent decides what actions and badges to show — this component
 *   only provides the card layout shell.
 *
 * Angular Concepts Demonstrated:
 *   - Q2  (ViewEncapsulation.Emulated):
 *       Explicitly set to Emulated (the default). Component styles are scoped
 *       so `.card` here does NOT affect any other `.card` class in the app.
 *       Angular adds _ngcontent-* attributes to enforce isolation.
 *       Global styles (Bootstrap, Tailwind, app styles.scss) still flow IN.
 *
 *       Three modes and when to use each:
 *         Emulated  → 99% of cases. Scoped styles + global design system flows in.
 *         None      → Widget intentionally sets global styles (e.g. overlay/toast).
 *         ShadowDom → Embedding Angular as a web component in a third-party page.
 *
 *   - Q5  (@ContentChild — queries projected content):
 *       Queries the <button> element projected by the parent via <ng-content>.
 *       Available in ngAfterContentInit (not ngOnInit — projected content
 *       is resolved AFTER view init). Used here to auto-add a11y role attribute.
 *
 *   - Q6  (ng-content multi-slot projection):
 *       Three named slots: [card-badge], [card-actions], and default catch-all.
 *       Parent injects any content it wants into these slots.
 *
 *       Example — multi-slot usage:
 *         <app-product-card [product]="item">
 *           <span card-badge>SALE</span>           <!-- slot 1 -->
 *           <button card-actions>Add</button>       <!-- slot 2 -->
 *           <p>Free delivery over $100</p>          <!-- default slot -->
 *         </app-product-card>
 *
 *   - Q9  (ChangeDetectionStrategy.OnPush):
 *       Re-renders ONLY when @Input() reference changes or an event fires.
 *       Parent must pass a new object reference when updating — not mutate.
 *
 *       Example — correct immutable update:
 *         // WRONG: product.price = 20;  (mutation, OnPush won't detect)
 *         // RIGHT: this.product = { ...this.product, price: 20 };
 *
 *   - Q7  (@Input() setter for transformation):
 *       The `product` input uses a setter to transform/validate the value
 *       as it arrives. Setter vs ngOnChanges: use setter for a single input
 *       transformation, ngOnChanges when you need to react to multiple inputs.
 *
 * Usage:
 *   <app-product-card [product]="item">
 *     <!-- Slot 1: badge (new/sale/etc.) -->
 *     <span card-badge class="badge-sale">SALE</span>
 *
 *     <!-- Slot 2: action buttons -->
 *     <button card-actions (click)="addToCart(item)">Add to Cart</button>
 *
 *     <!-- Default slot: extra description, tags, etc. -->
 *     <p>Free delivery on orders over $100</p>
 *   </app-product-card>
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  Input,
  ContentChild,
  ContentChildren,
  AfterContentInit,
  OnDestroy,
  ElementRef,
  QueryList,
  Renderer2,
  ChangeDetectionStrategy,
  ViewEncapsulation,
} from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Product } from '../../../models/product.model';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
  standalone: false,

  /**
   * Q2 (ViewEncapsulation.Emulated — explicitly set):
   * Angular's DEFAULT. Styles defined in product-card.component.scss are
   * scoped ONLY to this component's DOM — they won't leak out.
   * Global styles from styles.scss still flow IN, so design-system classes work.
   *
   * When to choose:
   *   Emulated  → 99% of cases. Scoped styles + global design system works.
   * None      → Widget intentionally sets global styles (overlay, toast, dark-mode toggler).
   *   ShadowDom → Embedding Angular as a web component in a 3rd-party page.
   */
  encapsulation: ViewEncapsulation.Emulated,

  /**
   * Q9 (OnPush):
   * Only re-checks this component when:
   *   1. @Input() product reference changes (new object, not mutation)
   *   2. A DOM event fires inside
   *   3. The async pipe emits
   *   4. ChangeDetectorRef.markForCheck() is called
   * For a product display card that only changes when the parent passes a new
   * product object, OnPush is always safe and cuts unnecessary CD cycles.
   */
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent implements AfterContentInit, OnDestroy {

  /**
   * Q7 (@Input() with setter — transforms value on arrival):
   * When the parent binds [product]="p", this setter fires.
   * Here we apply a defensive default to avoid null-reference errors
   * before the template renders.
   *
   * Rule: use setter for per-property transformation; use ngOnChanges()
   * when you need to react to multiple @Input() changes together (Q7).
   */
  private _product!: Product;

  @Input()
  set product(value: Product) {
    // Guard: ensure incoming product always has a display name
    this._product = value ?? { id: 0, name: 'Unknown Product', price: 0, description: '', image: 'assets/images/products/vitamin-d3.jpg', category: '', inStock: false };
  }

  get product(): Product {
    return this._product;
  }

  /**
   * Q5 (@ContentChild — queries projected content):
   * Queries the first <button> element that the PARENT projected into
   * the [card-actions] slot. Available from ngAfterContentInit onward.
   *
   * @ContentChild vs @ViewChild (Q5):
   *   @ViewChild   → queries THIS component's own template (what you wrote here)
   *   @ContentChild → queries what the PARENT passed in via <ng-content>
   *
   * Example: parent writes <button card-actions>Add to Cart</button>
   * → this.actionButton references that element so we can set a11y attributes.
   */
  @ContentChild('cardAction') actionButton?: ElementRef;

  /**
   * Q103 (@ContentChildren): live list of ALL projected action elements.
   * If parent projects multiple #cardAction elements, QueryList tracks them.
   */
  @ContentChildren('cardAction', { read: ElementRef }) actionButtons!: QueryList<ElementRef<HTMLElement>>;

  private destroy$ = new Subject<void>();

  constructor(private renderer: Renderer2) {}

  /**
   * Q5 (ngAfterContentInit — when @ContentChild is available):
   * @ContentChild is resolved AFTER the projected content initialises —
   * NOT in the constructor or ngOnInit. Using @ContentChild in ngOnInit
   * would give undefined because the projected content hasn't been stamped yet.
   */
  ngAfterContentInit(): void {
    // Q110: use Renderer2 (SSR-safe) instead of direct nativeElement mutation.
    this.enhanceProjectedActions();

    // Q103: QueryList is live — re-apply enhancements if projected actions change.
    this.actionButtons.changes
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.enhanceProjectedActions());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private enhanceProjectedActions(): void {
    this.actionButtons.forEach((ref: ElementRef<HTMLElement>) => {
      const el = ref.nativeElement;
      if (!el.getAttribute('role')) {
        this.renderer.setAttribute(el, 'role', 'button');
      }
      if (!el.getAttribute('aria-label')) {
        this.renderer.setAttribute(el, 'aria-label', `Action for ${this.product.name}`);
      }
    });

    // Keep backward compatibility with single ContentChild usage.
    if (this.actionButton?.nativeElement && !this.actionButton.nativeElement.getAttribute('role')) {
      this.renderer.setAttribute(this.actionButton.nativeElement, 'role', 'button');
    }
  }

  /** Convenience getter: truncated description for the card body */
  get shortDescription(): string {
    const max = 80;
    return this._product?.description?.length > max
      ? this._product.description.slice(0, max) + '…'
      : (this._product?.description ?? '');
  }
}
