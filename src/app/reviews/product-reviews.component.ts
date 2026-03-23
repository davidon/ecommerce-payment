/**
 * ═══════════════════════════════════════════════════════════════════
 * Product Reviews Component — Browse & submit product reviews
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q101: ng-template + ngTemplateOutlet ───
 *
 *   CONCEPT:
 *     <ng-template> defines a reusable TEMPLATE FRAGMENT that is NOT rendered
 *     by default. It only renders when explicitly stamped out via:
 *       (a) *ngTemplateOutlet — inline rendering with context data
 *       (b) ViewContainerRef.createEmbeddedView() — programmatic rendering
 *
 *   ngTemplateOutlet:
 *     A STRUCTURAL DIRECTIVE that renders an ng-template at a specific
 *     location in the DOM. You can pass a "context" object to inject data
 *     into the template's let- variables:
 *       <ng-container *ngTemplateOutlet="starDisplay; context: { rating: 4.5 }">
 *     Inside the template, `let-rating="rating"` reads the context.rating.
 *
 *   vs. Creating a child component:
 *     Both achieve reuse. ng-template is lighter (no component class),
 *     but a child component has its own lifecycle, inputs, and change detection.
 *     Use ng-template for simple display logic; use a component for complex logic.
 *
 *   HERE: The star display (★★★★☆) is used in 2 places:
 *     1. Product rating summary (20px, average rating)
 *     2. Each individual review card (16px, individual rating)
 *     Instead of duplicating the HTML, we define it once as #starDisplay
 *     and stamp it out with different context (rating, size).
 *
 * ─── Q108: ng-container ───
 *
 *   CONCEPT:
 *     <ng-container> is a grouping element that DOES NOT render any DOM.
 *     It's Angular's equivalent of React's <Fragment> (<> </>) or Vue's <template>.
 *
 *   WHY NEEDED:
 *     You cannot put two structural directives on the same element:
 *       <div *ngIf="cond" *ngFor="let x of items">  // ERROR: not allowed
 *     Instead:
 *       <ng-container *ngIf="cond">
 *         <div *ngFor="let x of items">...</div>
 *       </ng-container>
 *     ng-container disappears from the DOM — no extra <div> in the rendered output.
 *
 * ─── Q137: OnPush Change Detection Strategy ───
 *
 *   CONCEPT:
 *     Angular's default change detection checks ALL components on every event.
 *     OnPush tells Angular: "Only check this component when one of these happens:"
 *       1. An @Input() reference changes (new object/array, not mutation)
 *       2. An event handler fires inside THIS component (click, submit)
 *       3. An Observable subscribed via | async emits a new value
 *       4. ChangeDetectorRef.markForCheck() is called manually
 *
 *   PERFORMANCE BENEFIT:
 *     Without OnPush: A click ANYWHERE in the app triggers change detection
 *     in this component — even if nothing changed.
 *     With OnPush: Angular SKIPS this component unless one of the 4 triggers
 *     above occurs. In a large app with many components, this saves significant
 *     rendering time.
 *
 *   WHY IT WORKS HERE:
 *     - reviews$ is an Observable subscribed via | async (trigger #3)
 *     - User actions (click, submit) are event handlers (trigger #2)
 *     - No mutable state is shared via @Input (no risk of missed updates)
 *
 * ─── Q116: takeUntil for Subscription Cleanup ───
 *
 *   CONCEPT:
 *     When a component subscribes to an Observable in ngOnInit, it MUST
 *     unsubscribe in ngOnDestroy to prevent memory leaks. The takeUntil
 *     pattern uses a "destroy signal" Subject:
 *       observable$.pipe(takeUntil(this.destroy$)).subscribe(...)
 *     In ngOnDestroy: this.destroy$.next() — completes ALL subscriptions.
 *
 *   vs. manual unsubscribe:
 *     With manual: save each Subscription, call .unsubscribe() in ngOnDestroy
 *     With takeUntil: ONE destroy$ signal cleans up ALL subscriptions
 *
 *   NOTE: | async pipe handles unsubscription automatically — takeUntil
 *   is only needed for .subscribe() calls in the TypeScript code, not for
 *   template bindings.
 *
 * Other Q-topics demonstrated (see template for inline examples):
 *   Q102 (ContentChild vs ViewChild):  Could use @ViewChild for form ref.
 *   Q105 (exportAs):  HighlightDirective exported, accessed in template.
 *   Q107 (*appUnless):  Custom structural directive used for "Write Review" toggle.
 *   Q109 (Input setter vs ngOnChanges):  selectProduct() acts like an setter.
 *   Q112 (combineLatest):  Could combine product + reviews streams.
 *   Q131 (ControlValueAccessor):  Star rating could be a CVA component.
 *   Q135 (impure pipe):  timeAgo pipe on review dates.
 *   Q136 (truncate pipe):  Truncate long review comments.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, Observable } from 'rxjs';
import { takeUntil, map } from 'rxjs/operators';
import { Product, SAMPLE_PRODUCTS } from '../models/product.model';
import { ReviewService, ProductReview } from '../services/review.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-product-reviews',
  templateUrl: './product-reviews.component.html',
  styleUrls: ['./product-reviews.component.scss'],
  standalone: false,
  /**
   * Q137: OnPush — this component only re-renders when:
   *   - reviews$ | async emits new data (review added, helpful incremented)
   *   - User clicks a button/tab (event handler)
   *   Any event OUTSIDE this component (in nav, other pages) is SKIPPED.
   */
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductReviewsComponent implements OnInit, OnDestroy {
  /** All products from the sample catalog — displayed as tabs */
  products: Product[] = SAMPLE_PRODUCTS;

  /** Currently selected product — determines which reviews to show */
  selectedProduct: Product | null = null;

  /**
   * Observable streams bound via | async in template.
   * The ! (definite assignment assertion) tells TypeScript these ARE assigned
   * before use (in ngOnInit via selectProduct). Without !, TypeScript would
   * error: "has no initializer and is not definitely assigned".
   */
  reviews$!: Observable<ProductReview[]>;
  averageRating$!: Observable<number>;

  /** Reactive form for the review submission (Q41) */
  reviewForm!: FormGroup;
  selectedRating = 0;        // Star rating (not part of form — manual management)
  showReviewForm = false;    // Toggle: controls *appUnless and *ngIf in template

  /**
   * Q116: Destroy signal for takeUntil cleanup.
   * When this Subject emits, ALL subscriptions piped through takeUntil(destroy$)
   * automatically complete. Used in ngOnDestroy.
   */
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    /**
     * public: Exposed to the template so it can call reviewService.markHelpful()
     * and authService.getUser() directly. Using `public` avoids creating
     * wrapper methods in the component just to delegate to the service.
     */
    public reviewService: ReviewService,
    public authService: AuthService,
  ) {}

  ngOnInit(): void {
    // Select the first product by default so reviews show immediately
    this.selectProduct(this.products[0]);

    // Q41 (Reactive Forms): Create form with validators
    this.reviewForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      comment: ['', [Validators.required, Validators.minLength(10)]],
    });
  }

  /**
   * Q116: Emit destroy signal to clean up all takeUntil subscriptions.
   * .next() triggers the completion, .complete() ensures the Subject itself
   * is properly disposed.
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Switch to a different product — updates both the reviews$ and
   * averageRating$ Observable streams. The template's | async pipes
   * automatically re-subscribe to the new Observables.
   *
   * Q109 (Input setter concept): This acts like an input setter —
   * when the selected product changes, derived state (reviews$, averageRating$)
   * is recalculated. In a parent-child architecture, this would be:
   *   @Input() set productId(id: number) { this.loadReviews(id); }
   */
  selectProduct(product: Product): void {
    this.selectedProduct = product;
    this.reviews$ = this.reviewService.getReviewsForProduct(product.id);
    this.averageRating$ = this.reviewService.getAverageRating(product.id);
    this.showReviewForm = false;   // Reset form visibility when switching products
    this.selectedRating = 0;       // Reset star selection
  }

  setRating(rating: number): void {
    this.selectedRating = rating;
  }

  /**
   * Submit a new review to ReviewService.
   * Guard clause checks: form validity, star rating selected, product selected.
   * After submission, resets the form and hides it.
   */
  submitReview(): void {
    if (this.reviewForm.invalid || this.selectedRating === 0 || !this.selectedProduct) return;
    const user = this.authService.getUser();
    this.reviewService.addReview({
      productId: this.selectedProduct.id,
      userName: user?.username || 'Anonymous',  // ?. optional chaining: null-safe
      rating: this.selectedRating,
      title: this.reviewForm.value.title,
      comment: this.reviewForm.value.comment,
    });
    this.reviewForm.reset();     // Clear all form fields
    this.selectedRating = 0;     // Reset stars
    this.showReviewForm = false; // Hide form, show "Write Review" button again
  }

  markHelpful(reviewId: number): void {
    this.reviewService.markHelpful(reviewId);  // Immutable update in service
  }

  /**
   * Generate array [1,2,3,4,5] for star rendering.
   * Used by the #starDisplay ng-template (Q101) and the star selector.
   * Each number represents a star position; [class.filled]="s <= rating"
   * determines if it's filled (★) or empty-looking.
   */
  getStars(): number[] {
    return [1, 2, 3, 4, 5];
  }

  /**
   * Q15 (trackBy): Tells *ngFor to track items by review.id instead of
   * index. When the array changes (new review added), Angular only
   * creates ONE new DOM element instead of re-creating the entire list.
   * Critical for OnPush performance (Q137).
   */
  trackByReviewId(index: number, review: ProductReview): number {
    return review.id;
  }

  trackByProductId(index: number, product: Product): number {
    return product.id;
  }
}
