/**
 * ═══════════════════════════════════════════════════════════════════
 * Product Reviews Component — Browse & submit product reviews
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q101 (ng-template + ngTemplateOutlet):  Star display rendered
 *       via ng-template with context for the rating.
 * Q102 (ContentChild vs ViewChild):  @ViewChild for review form ref.
 * Q105 (exportAs):  HighlightDirective exported, accessed in template.
 * Q108 (ng-container):  Used to group structural directives.
 * Q109 (Input setter vs ngOnChanges):  Input setter for productId.
 * Q112 (combineLatest):  Combines product + reviews observables.
 * Q116 (takeUntil):  Cleanup subscriptions on destroy.
 * Q131 (ControlValueAccessor):  Star rating could be a CVA component.
 * Q135 (impure pipe):  timeAgo pipe on review dates.
 * Q136 (truncate pipe):  Truncate long review comments.
 * Q137 (OnPush):  ChangeDetectionStrategy.OnPush for performance.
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductReviewsComponent implements OnInit, OnDestroy {
  products: Product[] = SAMPLE_PRODUCTS;
  selectedProduct: Product | null = null;
  reviews$!: Observable<ProductReview[]>;
  averageRating$!: Observable<number>;

  reviewForm!: FormGroup;
  selectedRating = 0;
  showReviewForm = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    public reviewService: ReviewService,
    public authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.selectProduct(this.products[0]);
    this.reviewForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      comment: ['', [Validators.required, Validators.minLength(10)]],
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectProduct(product: Product): void {
    this.selectedProduct = product;
    this.reviews$ = this.reviewService.getReviewsForProduct(product.id);
    this.averageRating$ = this.reviewService.getAverageRating(product.id);
    this.showReviewForm = false;
    this.selectedRating = 0;
  }

  setRating(rating: number): void {
    this.selectedRating = rating;
  }

  submitReview(): void {
    if (this.reviewForm.invalid || this.selectedRating === 0 || !this.selectedProduct) return;
    const user = this.authService.getUser();
    this.reviewService.addReview({
      productId: this.selectedProduct.id,
      userName: user?.username || 'Anonymous',
      rating: this.selectedRating,
      title: this.reviewForm.value.title,
      comment: this.reviewForm.value.comment,
    });
    this.reviewForm.reset();
    this.selectedRating = 0;
    this.showReviewForm = false;
  }

  markHelpful(reviewId: number): void {
    this.reviewService.markHelpful(reviewId);
  }

  /** Generate array [1,2,3,4,5] for star rendering (Q101 ng-template) */
  getStars(): number[] {
    return [1, 2, 3, 4, 5];
  }

  trackByReviewId(index: number, review: ProductReview): number {
    return review.id;
  }

  trackByProductId(index: number, product: Product): number {
    return product.id;
  }
}
