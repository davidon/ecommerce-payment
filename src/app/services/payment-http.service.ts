import {
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHeaders,
  HttpParams,
  HttpResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError, timer, forkJoin } from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  retry,
  switchMap,
} from 'rxjs/operators';

import { environment } from '../../environments/environment';

export interface PaymentTransaction {
  id: string;
  amount: number;
  currency: string;
  cardType: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed' | 'refunded';
  createdAt: string;
}

export interface CreatePaymentRequest {
  amount: number;
  currency: string;
  cardToken: string;
  orderId: string;
}

export interface CreatePaymentResponse {
  id: string;
  status: 'pending' | 'authorized' | 'captured' | 'failed';
  approvedAt?: string;
}

export interface ReceiptUploadResponse {
  paymentId: string;
  receiptUrl: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentHttpService {
  private readonly baseUrl = `${environment.apiUrl}/payments`;

  constructor(private http: HttpClient) {}

  // Q71 + Q72 + Q78: typed GET with query params and headers
  // Q114: retry with exponential backoff for transient network failures
  getTransactions(page: number, limit: number, status?: string): Observable<PaymentTransaction[]> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));

    if (status) {
      params = params.set('status', status);
    }

    const headers = new HttpHeaders({
      'X-Client': 'credit-card-payment-app',
      'X-Feature': 'q71-q80-http',
    });

    return this.http
      .get<PaymentTransaction[]>(this.baseUrl, { params, headers })
      .pipe(
        // Q114: retry with exponential backoff.
        // count: 3 — make up to 3 retry attempts after the initial failure.
        // delay: (error, retryIndex) — function that returns an Observable the
        //   retry operator waits for before re-subscribing. retryIndex is 1-based.
        //   timer(retryIndex * 1000) waits 1s, 2s, 3s — exponential-linear backoff.
        //   Only retry on 5xx server errors or network errors (status 0).
        //   4xx client errors (400, 401, 404) should NOT be retried — the problem
        //   is with the request, not the server.
        retry({
          count: 3,
          delay: (error: HttpErrorResponse, retryIndex: number) => {
            if (error.status !== 0 && error.status < 500) {
              return throwError(() => error);  // Don't retry client errors
            }
            return timer(retryIndex * 1000);   // 1s, 2s, 3s backoff
          },
        }),
        catchError((error) => this.handleHttpError(error)),
      );
  }

  // Q79 observe:'body' is default (explicit here for clarity)
  getTransactionBody(id: string): Observable<PaymentTransaction> {
    return this.http
      .get<PaymentTransaction>(`${this.baseUrl}/${id}`, { observe: 'body' })
      .pipe(catchError((error) => this.handleHttpError(error)));
  }

  // Q79 observe:'response' returns status + headers + body
  getTransactionResponse(id: string): Observable<HttpResponse<PaymentTransaction>> {
    return this.http
      .get<PaymentTransaction>(`${this.baseUrl}/${id}`, { observe: 'response' })
      .pipe(catchError((error) => this.handleHttpError(error)));
  }

  // Q71: POST create
  // Q114: retry with backoff — safe for idempotent-keyed payment creation.
  // In production, the server should use the orderId as an idempotency key
  // so duplicate retries don't create multiple charges.
  createPayment(payload: CreatePaymentRequest): Observable<CreatePaymentResponse> {
    return this.http
      .post<CreatePaymentResponse>(this.baseUrl, payload)
      .pipe(
        retry({
          count: 2,
          delay: (error: HttpErrorResponse, retryIndex: number) => {
            if (error.status !== 0 && error.status < 500) {
              return throwError(() => error);
            }
            return timer(retryIndex * 1500);  // 1.5s, 3s backoff for mutations
          },
        }),
        catchError((error) => this.handleHttpError(error)),
      );
  }

  // Q71: PATCH partial update
  patchPayment(id: string, changes: Partial<CreatePaymentResponse>): Observable<CreatePaymentResponse> {
    return this.http
      .patch<CreatePaymentResponse>(`${this.baseUrl}/${id}`, changes)
      .pipe(catchError((error) => this.handleHttpError(error)));
  }

  // Q71: DELETE
  deletePayment(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${id}`)
      .pipe(catchError((error) => this.handleHttpError(error)));
  }

  // Q77 + Q79: file upload with progress events
  uploadReceipt(paymentId: string, file: File): Observable<HttpEvent<ReceiptUploadResponse>> {
    const formData = new FormData();
    formData.append('receipt', file);

    return this.http
      .post<ReceiptUploadResponse>(`${this.baseUrl}/${paymentId}/receipt`, formData, {
        observe: 'events',
        reportProgress: true,
      })
      .pipe(catchError((error) => this.handleHttpError(error)));
  }

  // Q76: switchMap cancels previous in-flight request when a new term arrives
  searchTransactions(term$: Observable<string>): Observable<PaymentTransaction[]> {
    return term$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((term) => {
        const q = term.trim();
        if (!q) {
          return of([]);
        }

        return this.http
          .get<PaymentTransaction[]>(`${this.baseUrl}/search`, {
            params: { q },
          })
          .pipe(catchError(() => of([])));
      }),
    );
  }

  /**
   * Q113: forkJoin — Parallel HTTP Requests
   *
   * CONCEPT:
   *   forkJoin subscribes to ALL source Observables simultaneously and
   *   waits for ALL of them to COMPLETE. When all complete, it emits a
   *   single value — an array (or object) of the LAST emitted value from each.
   *
   *   Use forkJoin when you need data from multiple independent endpoints
   *   and want to wait for ALL responses before proceeding.
   *
   *   forkJoin vs combineLatest:
   *     forkJoin     — waits for ALL to COMPLETE, emits ONCE (ideal for HTTP)
   *     combineLatest — emits every time ANY source emits (ideal for streams)
   *
   *   forkJoin vs Promise.all():
   *     Very similar! forkJoin is the RxJS equivalent of Promise.all().
   *     Both wait for all async operations to finish. Difference: forkJoin
   *     works with Observables and supports cancellation via unsubscribe.
   *
   *   Object form (used here) maps keys to results for named access:
   *     forkJoin({ a: obs1, b: obs2 }) → { a: result1, b: result2 }
   *
   * HERE: Fetches transaction by ID, full list, and search results in parallel.
   *   In a real dashboard, this would load charts, stats, and recent data
   *   all at once — faster than sequential calls.
   */
  getTransactionDashboard(transactionId: string): Observable<{
    transaction: PaymentTransaction;
    recentTransactions: PaymentTransaction[];
  }> {
    return forkJoin({
      transaction: this.getTransactionBody(transactionId),
      recentTransactions: this.getTransactions(1, 5),
    });
  }

  // Q74: map HttpErrorResponse to a user-friendly Error
  private handleHttpError(error: HttpErrorResponse): Observable<never> {
    let message = 'Unexpected API error.';

    if (error.status === 0) {
      message = 'Network error. Check your internet connection.';
    } else if (error.status === 400) {
      message = 'Bad request. Please verify your input.';
    } else if (error.status === 401) {
      message = 'Unauthorized. Please sign in again.';
    } else if (error.status === 404) {
      message = 'Requested resource was not found.';
    } else if (error.status >= 500) {
      message = 'Server error. Please try again shortly.';
    }

    return throwError(() => new Error(message));
  }
}
