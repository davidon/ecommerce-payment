/**
 * ═══════════════════════════════════════════════════════════════════
 * Product Review Model & Service
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q115 (BehaviorSubject):  Reviews stored reactively.
 * Q117 (custom RxJS operator):  Could add a custom filterByProduct operator.
 * Q131 (ControlValueAccessor):  StarRatingComponent (Q&A example) bridges
 *       the review form's rating field with Angular forms.
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ProductReview {
  id: number;
  productId: number;
  userName: string;
  rating: number;       // 1-5 stars
  title: string;
  comment: string;
  date: Date;
  helpful: number;
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private reviewsSubject = new BehaviorSubject<ProductReview[]>([
    { id: 1, productId: 1, userName: 'AudioFan42', rating: 5, title: 'Best headphones ever!', comment: 'Crystal clear audio and amazing noise cancellation. Battery lasts all week.', date: new Date('2026-02-15'), helpful: 12 },
    { id: 2, productId: 1, userName: 'TechReviewer', rating: 4, title: 'Great value', comment: 'Very comfortable for long sessions. Bluetooth range could be better.', date: new Date('2026-03-01'), helpful: 8 },
    { id: 3, productId: 3, userName: 'KeyboardNerd', rating: 5, title: 'Cherry MX Blue perfection', comment: 'Tactile feedback is outstanding. RGB looks gorgeous. Build quality is premium.', date: new Date('2026-01-20'), helpful: 15 },
    { id: 4, productId: 3, userName: 'QuietTyper', rating: 3, title: 'Too loud for office', comment: 'Great keyboard but the blue switches are really noisy. Get browns for office use.', date: new Date('2026-02-28'), helpful: 6 },
    { id: 5, productId: 4, userName: 'DesignPro', rating: 5, title: 'Stunning display', comment: '4K IPS panel with amazing colour accuracy. USB-C is super convenient.', date: new Date('2026-03-10'), helpful: 10 },
    { id: 6, productId: 2, userName: 'RoadWarrior', rating: 4, title: 'Essential travel companion', comment: 'Compact and works great. Wish it had ethernet port too.', date: new Date('2026-02-05'), helpful: 7 },
    { id: 7, productId: 5, userName: 'ErgonomicsFan', rating: 4, title: 'Solid laptop stand', comment: 'Good build quality. Adjustable angle is nice. Keeps my laptop cool.', date: new Date('2026-03-15'), helpful: 4 },
  ]);

  readonly reviews$ = this.reviewsSubject.asObservable();

  getReviewsForProduct(productId: number): Observable<ProductReview[]> {
    return this.reviews$.pipe(
      map(reviews => reviews
        .filter(r => r.productId === productId)
        .sort((a, b) => b.date.getTime() - a.date.getTime())
      ),
    );
  }

  getAverageRating(productId: number): Observable<number> {
    return this.getReviewsForProduct(productId).pipe(
      map(reviews => {
        if (reviews.length === 0) return 0;
        return +(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
      }),
    );
  }

  addReview(review: Omit<ProductReview, 'id' | 'date' | 'helpful'>): void {
    const current = this.reviewsSubject.getValue();
    const newReview: ProductReview = {
      ...review,
      id: current.length + 1,
      date: new Date(),
      helpful: 0,
    };
    this.reviewsSubject.next([...current, newReview]);
  }

  markHelpful(reviewId: number): void {
    const current = this.reviewsSubject.getValue();
    this.reviewsSubject.next(
      current.map(r => r.id === reviewId ? { ...r, helpful: r.helpful + 1 } : r)
    );
  }
}
