/**
 * ═══════════════════════════════════════════════════════════════════
 * Product Review Model & Service
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q115: BehaviorSubject for Reactive State ───
 *
 *   CONCEPT:
 *     BehaviorSubject holds a current value and emits it to new subscribers.
 *     Here it stores the complete array of reviews. When a review is added
 *     or a "helpful" count incremented, we call .next() with a new array,
 *     and ALL subscribers (components displaying reviews) automatically
 *     update — no manual refresh needed.
 *
 *   IMMUTABLE UPDATE PATTERN:
 *     Instead of mutating the array in place (current.push(newReview)),
 *     we create a NEW array: [...current, newReview]. This is required
 *     because:
 *       (a) BehaviorSubject compares by reference — mutating the same
 *           array doesn't trigger emission
 *       (b) OnPush components only detect changes when the @Input
 *           reference changes — same array reference = no re-render
 *       (c) It prevents bugs from shared mutable state
 *
 * ─── Q117: Custom RxJS Operator (concept) ───
 *
 *   CONCEPT:
 *     A custom RxJS operator is a function that takes an Observable and
 *     returns a new Observable with some transformation applied. You
 *     create one using pipe-able operator factories:
 *
 *       function filterByProduct(productId: number) {
 *         return (source$: Observable<ProductReview[]>) =>
 *           source$.pipe(filter(reviews => reviews.some(r => r.productId === productId)));
 *       }
 *
 *   WHY USEFUL:
 *     Encapsulates reusable transformation logic. Instead of repeating
 *     .pipe(map(...), filter(...)) in every component, you write it once.
 *
 *   HERE: We use map(reviews => reviews.filter(...)) inline in
 *   getReviewsForProduct() — simple enough not to need a custom operator.
 *   A custom operator would make sense if the filtering logic were reused
 *   across multiple services.
 *
 * ─── Q131: ControlValueAccessor (concept) ───
 *
 *   CONCEPT:
 *     ControlValueAccessor is the interface that bridges custom form components
 *     with Angular's forms API (both reactive and template-driven). A component
 *     implementing CVA can be used with formControlName or [(ngModel)].
 *
 *   INTERFACE METHODS:
 *     writeValue(value)           — Angular calls this to push a form value INTO the component
 *     registerOnChange(fn)        — Component calls fn(newValue) when its internal value changes
 *     registerOnTouched(fn)       — Component calls fn() when the user "touches" it (blur)
 *     setDisabledState?(disabled) — Angular calls this for disabled/enabled toggle
 *
 *   HOW IT WOULD APPLY HERE:
 *     A <app-star-rating> component could implement CVA so it works as:
 *       <app-star-rating formControlName="rating"></app-star-rating>
 *     The star rating would internally manage clicks and call onChange(selectedRating).
 *     Currently we use manual selectedRating + setRating() in ProductReviewsComponent,
 *     which works but doesn't integrate with Angular form validation.
 *
 *   WITH CVA: form.value.rating returns the selected star count directly.
 *   WITHOUT CVA: we manually manage selectedRating and merge it with form.value.
 * ═══════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Shape of a single product review.
 * rating 1-5 maps to star display via ng-template in ProductReviewsComponent (Q101).
 * helpful count is incremented immutably via markHelpful().
 */
export interface ProductReview {
  id: number;
  productId: number;     // Links to Product.id from product.model.ts
  userName: string;
  rating: number;        // 1-5 stars — displayed using ng-template + ngTemplateOutlet (Q101)
  title: string;
  comment: string;
  date: Date;            // Displayed using TimeAgoPipe (Q135) — "5m ago", "2d ago"
  helpful: number;       // Incremented per click: immutable update via .map() below
}

@Injectable({ providedIn: 'root' })   // Q128: Singleton — all components share the same reviews
export class ReviewService {
  /**
   * Q115: BehaviorSubject seeded with sample reviews.
   *
   * Why seed data instead of empty?
   *   For demo purposes — the reviews page shows data immediately.
   *   In production, this would start empty and be populated from an HTTP call:
   *     this.http.get<ProductReview[]>('/api/reviews').pipe(
   *       tap(reviews => this.reviewsSubject.next(reviews))
   *     );
   */
  private reviewsSubject = new BehaviorSubject<ProductReview[]>([
    { id: 1, productId: 1, userName: 'AudioFan42', rating: 5, title: 'Best headphones ever!', comment: 'Crystal clear audio and amazing noise cancellation. Battery lasts all week.', date: new Date('2026-02-15'), helpful: 12 },
    { id: 2, productId: 1, userName: 'TechReviewer', rating: 4, title: 'Great value', comment: 'Very comfortable for long sessions. Bluetooth range could be better.', date: new Date('2026-03-01'), helpful: 8 },
    { id: 3, productId: 3, userName: 'KeyboardNerd', rating: 5, title: 'Cherry MX Blue perfection', comment: 'Tactile feedback is outstanding. RGB looks gorgeous. Build quality is premium.', date: new Date('2026-01-20'), helpful: 15 },
    { id: 4, productId: 3, userName: 'QuietTyper', rating: 3, title: 'Too loud for office', comment: 'Great keyboard but the blue switches are really noisy. Get browns for office use.', date: new Date('2026-02-28'), helpful: 6 },
    { id: 5, productId: 4, userName: 'DesignPro', rating: 5, title: 'Stunning display', comment: '4K IPS panel with amazing colour accuracy. USB-C is super convenient.', date: new Date('2026-03-10'), helpful: 10 },
    { id: 6, productId: 2, userName: 'RoadWarrior', rating: 4, title: 'Essential travel companion', comment: 'Compact and works great. Wish it had ethernet port too.', date: new Date('2026-02-05'), helpful: 7 },
    { id: 7, productId: 5, userName: 'ErgonomicsFan', rating: 4, title: 'Solid laptop stand', comment: 'Good build quality. Adjustable angle is nice. Keeps my laptop cool.', date: new Date('2026-03-15'), helpful: 4 },
  ]);

  /** Public read-only stream of all reviews. Components subscribe via | async. */
  readonly reviews$ = this.reviewsSubject.asObservable();

  /**
   * Returns an Observable of reviews filtered to productId, sorted newest-first.
   *
   * map() operator transforms the full review array into a filtered subset.
   * Because reviewsSubject is a BehaviorSubject, the returned Observable
   * immediately emits the current filtered reviews to any new subscriber.
   *
   * This re-runs automatically when reviewsSubject.next() is called (e.g., after
   * addReview or markHelpful), so the component list updates reactively.
   */
  getReviewsForProduct(productId: number): Observable<ProductReview[]> {
    return this.reviews$.pipe(
      map(reviews => reviews
        .filter(r => r.productId === productId)
        .sort((a, b) => b.date.getTime() - a.date.getTime())  // newest first
      ),
    );
  }

  /**
   * Computes average rating for a product as an Observable.
   * The + unary operator casts the .toFixed(1) string back to number: +"4.3" → 4.3
   */
  getAverageRating(productId: number): Observable<number> {
    return this.getReviewsForProduct(productId).pipe(
      map(reviews => {
        if (reviews.length === 0) return 0;
        return +(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
      }),
    );
  }

  /**
   * Adds a new review using IMMUTABLE UPDATE.
   *
   * Omit<ProductReview, 'id' | 'date' | 'helpful'>:
   *   TypeScript utility type — the caller provides all ProductReview fields
   *   EXCEPT id, date, and helpful (which are auto-generated here).
   *
   * [...current, newReview]:
   *   Creates a NEW array with all existing reviews + the new one.
   *   This triggers reactivity because .next() receives a new reference.
   *   If we did current.push(newReview), BehaviorSubject would emit the
   *   same array reference — OnPush components wouldn't detect the change.
   */
  addReview(review: Omit<ProductReview, 'id' | 'date' | 'helpful'>): void {
    const current = this.reviewsSubject.getValue();  // Q115: synchronous snapshot
    const newReview: ProductReview = {
      ...review,                    // Spread the caller's fields (productId, userName, rating, etc.)
      id: current.length + 1,       // Auto-increment ID (in production, the server generates this)
      date: new Date(),             // Current timestamp — will display as "just now" via TimeAgoPipe
      helpful: 0,                   // Starts at 0 helpful votes
    };
    this.reviewsSubject.next([...current, newReview]);  // Immutable: new array triggers all subscribers
  }

  /**
   * Increment the helpful count for a specific review — IMMUTABLE UPDATE.
   *
   * .map() creates a new array where only the matching review has helpful+1.
   * Every other review is returned unchanged (same reference — efficient).
   *
   * Spread syntax { ...r, helpful: r.helpful + 1 }:
   *   Creates a new object with all original properties, but overrides helpful.
   *   The original review object is NOT mutated.
   */
  markHelpful(reviewId: number): void {
    const current = this.reviewsSubject.getValue();
    this.reviewsSubject.next(
      current.map(r => r.id === reviewId ? { ...r, helpful: r.helpful + 1 } : r)
    );
  }
}
