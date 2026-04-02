import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { CreditCardPaymentComponent, CARD_TYPES, CardType } from './credit-card-payment.component';
import { PaymentStateService } from './payment-state.service';
import { CartService } from '../services/cart.service';
import { ORDER_CONFIG } from '../models/product.model';
import { SharedModule } from '../shared/shared.module';
import { CardTypeSelectorComponent } from './card-type-selector/card-type-selector.component';

describe('CreditCardPaymentComponent', () => {
  let component: CreditCardPaymentComponent;
  let fixture: ComponentFixture<CreditCardPaymentComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [SharedModule],
      declarations: [CreditCardPaymentComponent, CardTypeSelectorComponent],
      providers: [
        PaymentStateService,
        CartService,
        { provide: ORDER_CONFIG, useValue: { taxRate: 0.08, freeShippingThreshold: 100, shippingCost: 9.99 } },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CreditCardPaymentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the payment form with all required controls', () => {
    expect(component.paymentForm).toBeDefined();
    expect(component.paymentForm.contains('cardNumber')).toBeTrue();
    expect(component.paymentForm.contains('expiry')).toBeTrue();
    expect(component.paymentForm.contains('cvv')).toBeTrue();
    expect(component.paymentForm.contains('cardHolder')).toBeTrue();
    expect(component.paymentForm.contains('amount')).toBeTrue();
  });

  it('should have an invalid form when empty', () => {
    expect(component.paymentForm.valid).toBeFalse();
  });

  // ─── Card Type Detection On The Fly ───────────────────────────

  describe('Card Type Detection', () => {
    it('should detect Visa card starting with 4', () => {
      const card = component.detectCardType('4111111111111111');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Visa');
    });

    it('should detect Visa for partial input starting with 4', () => {
      const card = component.detectCardType('4');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Visa');
    });

    it('should detect Mastercard starting with 51', () => {
      const card = component.detectCardType('5111111111111118');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Mastercard');
    });

    it('should detect Mastercard starting with 55', () => {
      const card = component.detectCardType('5500000000000004');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Mastercard');
    });

    it('should detect Mastercard starting with 2-series (22-27)', () => {
      const card = component.detectCardType('2221000000000009');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Mastercard');
    });

    it('should detect Amex starting with 34', () => {
      const card = component.detectCardType('340000000000009');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Amex');
    });

    it('should detect Amex starting with 37', () => {
      const card = component.detectCardType('370000000000002');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Amex');
    });

    it('should detect Discover starting with 6011', () => {
      const card = component.detectCardType('6011000000000004');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Discover');
    });

    it('should detect Discover starting with 65', () => {
      const card = component.detectCardType('6500000000000002');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Discover');
    });

    it('should detect Diners Club starting with 300', () => {
      const card = component.detectCardType('30000000000004');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Diners Club');
    });

    it('should detect Diners Club starting with 36', () => {
      const card = component.detectCardType('36000000000008');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('Diners Club');
    });

    it('should detect JCB starting with 35', () => {
      const card = component.detectCardType('3530111333300000');
      expect(card).not.toBeNull();
      expect(card!.name).toBe('JCB');
    });

    it('should return null for empty input', () => {
      const card = component.detectCardType('');
      expect(card).toBeNull();
    });

    it('should return null for unrecognized card prefix', () => {
      const card = component.detectCardType('9999999999999999');
      expect(card).toBeNull();
    });

    it('should update detectedCard on card number input', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111111';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.detectedCard).not.toBeNull();
      expect(component.detectedCard!.name).toBe('Visa');
    });

    it('should display card type badge in template when card type is detected', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '5111';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('.card-type-badge .badge');
      expect(badge).not.toBeNull();
      expect(badge.textContent.trim()).toBe('Mastercard');
    });

    it('should not display card type badge when no card type is detected', () => {
      component.detectedCard = null;
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('.card-type-badge');
      expect(badge).toBeNull();
    });

    it('should change detected card type as user types different prefix', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;

      // Start typing Visa
      input.value = '4111';
      input.dispatchEvent(new Event('input'));
      expect(component.detectedCard!.name).toBe('Visa');

      // Clear and type Amex
      input.value = '3711';
      input.dispatchEvent(new Event('input'));
      expect(component.detectedCard!.name).toBe('Amex');
    });
  });

  // ─── Card Number Validation ───────────────────────────────────

  describe('Card Number Validation', () => {
    it('should mark card number invalid when empty', () => {
      const control = component.paymentForm.controls['cardNumber'];
      control.setValue('');
      control.markAsTouched();
      expect(control.hasError('required')).toBeTrue();
    });

    it('should validate a correct Visa card number (Luhn-valid)', () => {
      // 4111 1111 1111 1111 is a well-known Luhn-valid test number
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111111';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.errors).toBeNull();
    });

    it('should reject card number that fails Luhn check', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111112';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.hasError('luhnFailed')).toBeTrue();
    });

    it('should reject card number with wrong length for detected card type', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      // Visa expects 16 digits, providing only 12
      input.value = '411111111111';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.hasError('invalidLength')).toBeTrue();
    });

    it('should validate a correct Mastercard number', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '5500000000000004';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.errors).toBeNull();
    });

    it('should validate a correct Amex card number (15 digits)', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '378282246310005';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.errors).toBeNull();
    });
  });

  // ─── Card Number Auto-Format ──────────────────────────────────

  describe('Card Number Auto-Format', () => {
    it('should format Visa/Mastercard as XXXX XXXX XXXX XXXX', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111111';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.value).toBe('4111 1111 1111 1111');
    });

    it('should format Amex as XXXX XXXXXX XXXXX', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '378282246310005';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.value).toBe('3782 822463 10005');
    });

    it('should format Diners Club as XXXX XXXXXX XXXX', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '30569309025904';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.value).toBe('3056 930902 5904');
    });

    it('should strip non-digit characters and format correctly', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111-1111-1111-1111';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.value).toBe('4111 1111 1111 1111');
    });

    it('should truncate digits exceeding max length for card type', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      // Visa max is 16 digits, input 20
      input.value = '41111111111111119999';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      // Should only keep first 16 digits, formatted
      expect(control.value).toBe('4111 1111 1111 1111');
    });

    it('should format partial input correctly', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '411111';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['cardNumber'];
      expect(control.value).toBe('4111 11');
    });
  });

  // ─── CVV Label and Validation by Card Type ────────────────────

  describe('CVV Display by Card Type', () => {
    it('should default CVV label to "CVV" when no card detected', () => {
      component.detectedCard = null;
      expect(component.cvvLabel).toBe('CVV');
    });

    it('should display "CVV" for Visa', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111111';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvLabel).toBe('CVV');
    });

    it('should display "CVC" for Mastercard', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '5500000000000004';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvLabel).toBe('CVC');
    });

    it('should display "CID" for Amex', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '378282246310005';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvLabel).toBe('CID');
    });

    it('should display "CID" for Discover', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '6011000000000004';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvLabel).toBe('CID');
    });

    it('should render CVV label in the template', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '378282246310005';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const label = fixture.nativeElement.querySelector('label[for="cvv"]');
      expect(label.textContent.trim()).toBe('CID');
    });

    it('should default CVV max length to 3 when no card detected', () => {
      component.detectedCard = null;
      expect(component.cvvMaxLength).toBe(3);
    });

    it('should set CVV max length to 4 for Amex', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '378282246310005';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvMaxLength).toBe(4);
    });

    it('should set CVV max length to 3 for Visa', () => {
      const input = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      input.value = '4111111111111111';
      input.dispatchEvent(new Event('input'));

      expect(component.cvvMaxLength).toBe(3);
    });

    it('should validate 4-digit CVV for Amex', () => {
      // Set Amex card first
      const cardInput = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      cardInput.value = '378282246310005';
      cardInput.dispatchEvent(new Event('input'));

      const cvvControl = component.paymentForm.controls['cvv'];
      cvvControl.setValue('1234');
      expect(cvvControl.valid).toBeTrue();
    });

    it('should reject 3-digit CVV for Amex', () => {
      // Set Amex card first
      const cardInput = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      cardInput.value = '378282246310005';
      cardInput.dispatchEvent(new Event('input'));

      const cvvControl = component.paymentForm.controls['cvv'];
      cvvControl.setValue('123');
      expect(cvvControl.hasError('pattern')).toBeTrue();
    });

    it('should validate 3-digit CVV for Visa', () => {
      const cardInput = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      cardInput.value = '4111111111111111';
      cardInput.dispatchEvent(new Event('input'));

      const cvvControl = component.paymentForm.controls['cvv'];
      cvvControl.setValue('123');
      expect(cvvControl.valid).toBeTrue();
    });

    it('should strip non-digit characters from CVV input', () => {
      const cvvInput = fixture.nativeElement.querySelector('#cvv') as HTMLInputElement;
      cvvInput.value = '12ab';
      cvvInput.dispatchEvent(new Event('input'));

      expect(cvvInput.value).toBe('12');
    });
  });

  // ─── Expiry Date Auto-Format ──────────────────────────────────

  describe('Expiry Date (no need to enter /)', () => {
    it('should auto-insert slash after month digits', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '1225';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('12/25');
    });

    it('should not insert slash for only 2 digits', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '12';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('12');
    });

    it('should clamp month to 12 if user types month > 12', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '1525';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('12/25');
    });

    it('should clamp month to 01 if user types 00', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '0025';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('01/25');
    });

    it('should strip non-digit characters from expiry input', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '12/25';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('12/25');
    });

    it('should limit expiry to 4 digits (MM/YY format)', () => {
      const input = fixture.nativeElement.querySelector('#expiry') as HTMLInputElement;
      input.value = '122599';
      input.dispatchEvent(new Event('input'));

      const control = component.paymentForm.controls['expiry'];
      expect(control.value).toBe('12/25');
    });

    it('should mark expiry invalid when empty', () => {
      const control = component.paymentForm.controls['expiry'];
      control.setValue('');
      control.markAsTouched();
      expect(control.hasError('required')).toBeTrue();
    });

    it('should mark expiry invalid for incomplete format', () => {
      const control = component.paymentForm.controls['expiry'];
      control.setValue('12');
      control.markAsTouched();
      expect(control.hasError('invalidFormat')).toBeTrue();
    });

    it('should reject an expired date', () => {
      const control = component.paymentForm.controls['expiry'];
      // Use a date that is definitely in the past
      control.setValue('01/20');
      control.markAsTouched();
      expect(control.hasError('expired')).toBeTrue();
    });

    it('should accept a valid future expiry date', () => {
      const control = component.paymentForm.controls['expiry'];
      control.setValue('12/30');
      expect(control.errors).toBeNull();
    });
  });

  // ─── Cardholder Name Validation ───────────────────────────────

  describe('Cardholder Name Validation', () => {
    it('should mark name invalid when empty', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('');
      control.markAsTouched();
      expect(control.hasError('required')).toBeTrue();
    });

    it('should reject name with less than 2 characters', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('A');
      control.markAsTouched();
      expect(control.hasError('minlength')).toBeTrue();
    });

    it('should accept valid name with letters only', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('John Doe');
      expect(control.valid).toBeTrue();
    });

    it('should accept name with hyphens', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('Mary-Jane Watson');
      expect(control.valid).toBeTrue();
    });

    it('should accept name with apostrophes', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue("O'Brien");
      expect(control.valid).toBeTrue();
    });

    it('should reject name with numbers', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('John123');
      control.markAsTouched();
      expect(control.hasError('pattern')).toBeTrue();
    });

    it('should reject name with special characters', () => {
      const control = component.paymentForm.controls['cardHolder'];
      control.setValue('John@Doe');
      control.markAsTouched();
      expect(control.hasError('pattern')).toBeTrue();
    });
  });

  // ─── Amount Validation ────────────────────────────────────────

  describe('Amount Validation', () => {
    it('should mark amount invalid when empty', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('');
      control.markAsTouched();
      expect(control.hasError('required')).toBeTrue();
    });

    it('should reject zero amount', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('0');
      expect(control.hasError('invalidAmount')).toBeTrue();
    });

    it('should reject negative amount', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('-10');
      expect(control.hasError('invalidAmount')).toBeTrue();
    });

    it('should accept valid positive amount', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('100.50');
      expect(control.errors).toBeNull();
    });

    it('should reject amount exceeding hard max ($1 trillion)', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('1000000000001');
      expect(control.hasError('amountTooLarge')).toBeTrue();
    });

    it('should accept maximum boundary amount 999999.99', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('999999.99');
      expect(control.errors).toBeNull();
    });

    it('should reject non-numeric amount', () => {
      const control = component.paymentForm.controls['amount'];
      control.setValue('abc');
      expect(control.hasError('invalidAmount')).toBeTrue();
    });

    it('should strip non-numeric characters from amount input', () => {
      const input = fixture.nativeElement.querySelector('#amount') as HTMLInputElement;
      input.value = '$100.50abc';
      input.dispatchEvent(new Event('input'));

      expect(input.value).toBe('100.50');
    });

    it('should allow only one decimal point in amount', () => {
      const input = fixture.nativeElement.querySelector('#amount') as HTMLInputElement;
      input.value = '100.50.25';
      input.dispatchEvent(new Event('input'));

      // Second dot and digits after removed
      expect(input.value).toBe('100.50');
    });

    it('should limit to 2 decimal places', () => {
      const input = fixture.nativeElement.querySelector('#amount') as HTMLInputElement;
      input.value = '100.555';
      input.dispatchEvent(new Event('input'));

      expect(input.value).toBe('100.55');
    });
  });

  // ─── Form Submission ──────────────────────────────────────────

  describe('Form Submission', () => {
    const fillValidForm = () => {
      const cardInput = fixture.nativeElement.querySelector('#cardNumber') as HTMLInputElement;
      cardInput.value = '4111111111111111';
      cardInput.dispatchEvent(new Event('input'));

      component.paymentForm.controls['expiry'].setValue('12/30');
      component.paymentForm.controls['cvv'].setValue('123');
      component.paymentForm.controls['cardHolder'].setValue('John Doe');
      component.paymentForm.controls['amount'].setValue('100.00');
    };

    it('should have submit button disabled when form is invalid', () => {
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
      expect(button.disabled).toBeTrue();
    });

    it('should have submit button enabled when form is valid', () => {
      fillValidForm();
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
      expect(button.disabled).toBeFalse();
    });

    it('should not submit when form is invalid', () => {
      // Q119: onSubmit returns early if form is invalid — no emission on submit$
      spyOn(component['paymentState'], 'submitPayment');
      component.onSubmit();
      // Since submit goes through exhaustMap pipeline, give it a tick
      expect(component['paymentState'].submitPayment).not.toHaveBeenCalled();
    });

    it('should submit payment via exhaustMap pipeline when form is valid', () => {
      // Q119: onSubmit pushes to submit$ Subject → exhaustMap calls submitPayment
      spyOn(component['paymentState'], 'submitPayment');
      fillValidForm();
      component.onSubmit();

      // SECURITY: cardNumber now contains MASKED value, never raw PAN
      expect(component['paymentState'].submitPayment).toHaveBeenCalledWith(
        jasmine.objectContaining({
          cardNumber: '**** **** **** 1111',
          expiry: '12/30',
          cardHolder: 'John Doe',
          amount: 100.00,
          cardType: 'Visa',
        })
      );
    });

    it('should mask card number in payload (never raw PAN)', () => {
      spyOn(component['paymentState'], 'submitPayment');
      fillValidForm();
      component.onSubmit();

      const payload = (component['paymentState'].submitPayment as jasmine.Spy)
        .calls.mostRecent().args[0];
      // SECURITY: cardNumber must be masked — only last 4 visible
      expect(payload.cardNumber).toBe('**** **** **** 1111');
      expect(payload.cardNumber).not.toContain('4111111111111111');
    });
  });
});
