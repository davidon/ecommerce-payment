import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  AbstractControl,
  AsyncValidatorFn,
  ReactiveFormsModule,
} from '@angular/forms';
import { of } from 'rxjs';

import { CheckoutComponent } from './checkout.component';
import { CartService } from '../services/cart.service';
import { PaymentStateService } from '../credit-card-payment/payment-state.service';
import { PromoCodeService } from '../services/promo-code.service';
import { SharedModule } from '../shared/shared.module';

class CartServiceMock {
  total$ = of(199.99);
}

class PaymentStateServiceMock {
  setShippingAddress = jasmine.createSpy('setShippingAddress');
  goToStep = jasmine.createSpy('goToStep');
}

class PromoCodeServiceMock {
  validatePromoCode(): AsyncValidatorFn {
    return (_control: AbstractControl) => of(null);
  }

  getPromoResult(): null {
    return null;
  }
}

describe('CheckoutComponent', () => {
  let component: CheckoutComponent;
  let fixture: ComponentFixture<CheckoutComponent>;
  let paymentState: PaymentStateServiceMock;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CheckoutComponent],
      imports: [ReactiveFormsModule, SharedModule],
      providers: [
        { provide: CartService, useClass: CartServiceMock },
        { provide: PaymentStateService, useClass: PaymentStateServiceMock },
        { provide: PromoCodeService, useClass: PromoCodeServiceMock },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    paymentState = TestBed.inject(PaymentStateService) as unknown as PaymentStateServiceMock;

    fixture.detectChanges();
  });

  // Q91: basic TestBed setup and component creation
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Q93: reactive form has required controls and starts invalid
  it('should initialize address form with required controls', () => {
    expect(component.addressForm.contains('fullName')).toBeTrue();
    expect(component.addressForm.contains('postalCode')).toBeTrue();
    expect(component.addressForm.contains('promoCode')).toBeTrue();
    expect(component.addressForm.contains('extraEmails')).toBeTrue();
    expect(component.addressForm.valid).toBeFalse();
  });

  // Q93: set values and verify form validity
  it('should become valid with a complete valid shipping address', () => {
    component.addressForm.patchValue({
      fullName: 'John Doe',
      addressLine1: '123 Main Street',
      addressLine2: 'Suite 200',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'US',
      phone: '+1 555 123 4567',
      email: 'john@example.com',
      promoCode: 'SAVE10',
    });

    expect(component.addressForm.valid).toBeTrue();
  });

  // Q93: FormArray dynamic controls
  it('should add and remove extra recipient email controls', () => {
    expect(component.extraEmails.length).toBe(0);

    component.addExtraEmail();
    component.addExtraEmail();
    expect(component.extraEmails.length).toBe(2);

    component.extraEmails.at(0).setValue('recipient1@example.com');
    component.extraEmails.at(1).setValue('recipient2@example.com');
    expect(component.extraEmails.valid).toBeTrue();

    component.removeExtraEmail(0);
    expect(component.extraEmails.length).toBe(1);
    expect(component.extraEmails.at(0).value).toBe('recipient2@example.com');
  });

  // Q92: service mock verification through component behavior
  it('should call PaymentStateService with address and navigate to form step', () => {
    component.addressForm.patchValue({
      fullName: 'Jane Smith',
      addressLine1: '10 Downing Street',
      addressLine2: '',
      city: 'London',
      state: 'London',
      postalCode: 'SW1A 1AA',
      country: 'GB',
      phone: '+44 20 1234 5678',
      email: 'jane@example.com',
      promoCode: '',
    });

    component.proceedToPayment();

    expect(paymentState.setShippingAddress).toHaveBeenCalled();
    expect(paymentState.goToStep).toHaveBeenCalledWith('form');
  });

  it('should not navigate when form is invalid and should mark form as touched', () => {
    component.proceedToPayment();

    expect(paymentState.setShippingAddress).not.toHaveBeenCalled();
    expect(paymentState.goToStep).not.toHaveBeenCalled();
    expect(component.addressForm.touched).toBeTrue();
  });
});
