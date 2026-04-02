import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { HttpEventType } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import {
  PaymentHttpService,
  CreatePaymentRequest,
} from './payment-http.service';
import { environment } from '../../environments/environment';

describe('PaymentHttpService', () => {
  let service: PaymentHttpService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });

    service = TestBed.inject(PaymentHttpService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sends GET with params and headers for getTransactions', () => {
    service.getTransactions(2, 25, 'captured').subscribe((result) => {
      expect(result.length).toBe(1);
      expect(result[0].status).toBe('captured');
    });

    const req = httpMock.expectOne((request) =>
      request.url === `${environment.apiUrl}/payments`
      && request.method === 'GET'
      && request.params.get('page') === '2'
      && request.params.get('limit') === '25'
      && request.params.get('status') === 'captured'
      && request.headers.get('X-Client') === 'credit-card-payment-app'
    );

    req.flush([
      {
        id: 'pay_1',
        amount: 199,
        currency: 'USD',
        cardType: 'Visa',
        status: 'captured',
        createdAt: '2026-04-02T10:00:00Z',
      },
    ]);
  });

  it('returns full HttpResponse for observe: response', () => {
    service.getTransactionResponse('pay_2').subscribe((response) => {
      expect(response.status).toBe(200);
      expect(response.body?.id).toBe('pay_2');
      expect(response.headers.get('X-Trace-Id')).toBe('trace-123');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/payments/pay_2`);
    expect(req.request.method).toBe('GET');

    req.flush(
      {
        id: 'pay_2',
        amount: 99,
        currency: 'USD',
        cardType: 'Mastercard',
        status: 'authorized',
        createdAt: '2026-04-02T10:01:00Z',
      },
      {
        status: 200,
        statusText: 'OK',
        headers: { 'X-Trace-Id': 'trace-123' },
      },
    );
  });

  it('emits upload progress and final response for uploadReceipt', () => {
    const file = new File(['receipt-data'], 'receipt.png', { type: 'image/png' });

    const progress: number[] = [];
    let completed = false;

    service.uploadReceipt('pay_3', file).subscribe((event) => {
      if (event.type === HttpEventType.UploadProgress && event.total) {
        progress.push(Math.round((event.loaded / event.total) * 100));
      }
      if (event.type === HttpEventType.Response) {
        completed = true;
        expect(event.body?.paymentId).toBe('pay_3');
      }
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/payments/pay_3/receipt`);
    expect(req.request.method).toBe('POST');
    expect(req.request.reportProgress).toBeTrue();

    req.event({ type: HttpEventType.UploadProgress, loaded: 5, total: 10 });
    req.flush({ paymentId: 'pay_3', receiptUrl: '/receipts/pay_3.png' });

    expect(progress).toContain(50);
    expect(completed).toBeTrue();
  });

  it('maps HTTP 401 error into a friendly message', () => {
    const payload: CreatePaymentRequest = {
      amount: 100,
      currency: 'USD',
      cardToken: 'tok_x',
      orderId: 'order_1',
    };

    service.createPayment(payload).subscribe({
      next: () => fail('expected error'),
      error: (error: Error) => {
        expect(error.message).toBe('Unauthorized. Please sign in again.');
      },
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/payments`);
    expect(req.request.method).toBe('POST');

    req.flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
  });
});
