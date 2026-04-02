import {
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHeaders,
  HttpParams,
  HttpResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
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
      .pipe(catchError((error) => this.handleHttpError(error)));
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
  createPayment(payload: CreatePaymentRequest): Observable<CreatePaymentResponse> {
    return this.http
      .post<CreatePaymentResponse>(this.baseUrl, payload)
      .pipe(catchError((error) => this.handleHttpError(error)));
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
