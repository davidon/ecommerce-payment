import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

export interface CardType {
  name: string;
  pattern: RegExp;
  cvvName: string;
  cvvLength: number;
  cardNumberGrouping: number[];
  maxLength: number;
}

export const CARD_TYPES: CardType[] = [
  {
    name: 'Amex',
    pattern: /^3[47]/,
    cvvName: 'CID',
    cvvLength: 4,
    cardNumberGrouping: [4, 6, 5],
    maxLength: 15,
  },
  {
    name: 'Visa',
    pattern: /^4/,
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Mastercard',
    pattern: /^(5[1-5]|2[2-7])/,
    cvvName: 'CVC',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Discover',
    pattern: /^(6011|65|64[4-9])/,
    cvvName: 'CID',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Diners Club',
    pattern: /^(30[0-5]|36|38)/,
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 6, 4],
    maxLength: 14,
  },
  {
    name: 'JCB',
    pattern: /^(2131|1800|35)/,
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
];

@Component({
  selector: 'app-credit-card-payment',
  templateUrl: './credit-card-payment.component.html',
  styleUrls: ['./credit-card-payment.component.scss'],
  standalone: false,
})
export class CreditCardPaymentComponent implements OnInit {
  paymentForm!: FormGroup;
  detectedCard: CardType | null = null;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.paymentForm = this.fb.group({
      cardNumber: ['', [Validators.required, this.validateCardNumber.bind(this)]],
      expiry: ['', [Validators.required, this.validateExpiry.bind(this)]],
      cvv: ['', [Validators.required]],
      cardHolder: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/^[a-zA-Z\s\-']+$/)]],
      amount: ['', [Validators.required, this.validateAmount.bind(this)]],
    });
  }

  // ─── Card Number ───────────────────────────────────────────

  /** Strip all non-digit characters */
  private stripSpaces(value: string): string {
    return value.replace(/\D/g, '');
  }

  /** Detect card type from raw digits */
  detectCardType(digits: string): CardType | null {
    if (!digits) { return null; }
    return CARD_TYPES.find((card: CardType) => card.pattern.test(digits)) ?? null;
  }

  /** Auto-format card number and detect type on every keystroke */
  onCardNumberInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    const digits: string = this.stripSpaces(input.value);

    this.detectedCard = this.detectCardType(digits);

    const maxLen: number = this.detectedCard?.maxLength ?? 16;
    const trimmed: string = digits.substring(0, maxLen);
    const grouping: number[] = this.detectedCard?.cardNumberGrouping ?? [4, 4, 4, 4];
    const formatted: string = this.formatByGrouping(trimmed, grouping);

    // Update form value without emitting to avoid loop
    this.paymentForm.controls['cardNumber'].setValue(formatted, { emitEvent: false });

    // Update CVV validators when card type changes
    this.updateCvvValidators();
  }

  /** Group digits by the pattern (e.g. [4,6,5] for Amex → "XXXX XXXXXX XXXXX") */
  private formatByGrouping(digits: string, groups: number[]): string {
    const parts: string[] = [];
    let pos: number = 0;
    for (const len of groups) {
      if (pos >= digits.length) { break; }
      parts.push(digits.substring(pos, pos + len));
      pos += len;
    }
    return parts.join(' ');
  }

  /** Luhn algorithm validation */
  private luhnCheck(digits: string): boolean {
    if (!digits || digits.length < 12) { return false; }
    let sum: number = 0;
    let alternate: boolean = false;
    for (let i: number = digits.length - 1; i >= 0; i--) {
      let n: number = parseInt(digits[i], 10);
      if (alternate) {
        n *= 2;
        if (n > 9) { n -= 9; }
      }
      sum += n;
      alternate = !alternate;
    }
    return sum % 10 === 0;
  }

  /** Card number validator */
  private validateCardNumber(control: AbstractControl): ValidationErrors | null {
    const digits: string = this.stripSpaces(control.value || '');
    if (!digits) { return { required: true }; }

    const card: CardType | null = this.detectCardType(digits);
    const expectedLength: number = card?.maxLength ?? 16;

    if (digits.length !== expectedLength) {
      return { invalidLength: true };
    }
    if (!this.luhnCheck(digits)) {
      return { luhnFailed: true };
    }
    return null;
  }

  // ─── CVV ───────────────────────────────────────────────────

  /** Update CVV validators based on detected card type */
  private updateCvvValidators(): void {
    const cvvLength: number = this.detectedCard?.cvvLength ?? 3;
    const cvvControl: AbstractControl = this.paymentForm.controls['cvv'];
    cvvControl.setValidators([
      Validators.required,
      Validators.pattern(new RegExp(`^\\d{${cvvLength}}$`)),
    ]);
    cvvControl.updateValueAndValidity({ emitEvent: false });
  }

  /** Get the CVV label for the detected card type */
  get cvvLabel(): string {
    return this.detectedCard?.cvvName ?? 'CVV';
  }

  /** Get expected CVV length */
  get cvvMaxLength(): number {
    return this.detectedCard?.cvvLength ?? 3;
  }

  /** Allow only digits in CVV field */
  onCvvInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    input.value = input.value.replace(/\D/g, '').substring(0, this.cvvMaxLength);
    this.paymentForm.controls['cvv'].setValue(input.value, { emitEvent: false });
  }

  // ─── Expiry Date ───────────────────────────────────────────

  /** Auto-format expiry as MM/YY — user never types the slash */
  onExpiryInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    let digits: string = input.value.replace(/\D/g, '').substring(0, 4);

    // Clamp first two digits to valid month range
    if (digits.length >= 2) {
      let month: number = parseInt(digits.substring(0, 2), 10);
      if (month > 12) { month = 12; }
      if (month < 1 && digits.length >= 2) { month = 1; }
      digits = month.toString().padStart(2, '0') + digits.substring(2);
    }

    let formatted: string = digits;
    if (digits.length > 2) {
      formatted = digits.substring(0, 2) + '/' + digits.substring(2);
    }

    this.paymentForm.controls['expiry'].setValue(formatted, { emitEvent: false });
    input.value = formatted;
  }

  /** Expiry date validator — must be MM/YY and not in the past */
  private validateExpiry(control: AbstractControl): ValidationErrors | null {
    const value: string = control.value || '';
    const match: RegExpMatchArray | null = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) { return { invalidFormat: true }; }

    const month: number = parseInt(match[1], 10);
    const year: number = parseInt(match[2], 10) + 2000;

    if (month < 1 || month > 12) { return { invalidMonth: true }; }

    const now: Date = new Date();
    const expiryDate: Date = new Date(year, month); // first day of NEXT month
    if (expiryDate <= now) { return { expired: true }; }

    return null;
  }

  // ─── Amount ────────────────────────────────────────────────

  /** Amount validator — must be a positive number */
  private validateAmount(control: AbstractControl): ValidationErrors | null {
    const value: number = parseFloat(control.value);
    if (isNaN(value) || value <= 0) { return { invalidAmount: true }; }
    if (value > 999999.99) { return { amountTooLarge: true }; }
    return null;
  }

  /** Allow only digits and one decimal point in amount field */
  onAmountInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    // Allow digits, one dot, and up to 2 decimal places
    let value: string = input.value.replace(/[^\d.]/g, '');
    const dotIndex: number = value.indexOf('.');
    if (dotIndex !== -1) {
      value = value.substring(0, dotIndex + 1) + value.substring(dotIndex + 1).replace(/\./g, '');
      value = value.substring(0, dotIndex + 3); // max 2 decimal places
    }
    input.value = value;
    this.paymentForm.controls['amount'].setValue(value, { emitEvent: false });
  }

  // ─── Submit ────────────────────────────────────────────────

  onSubmit(): void {
    if (this.paymentForm.invalid) { return; }

    const formValue = this.paymentForm.value as {
      cardNumber: string;
      expiry: string;
      cvv: string;
      cardHolder: string;
      amount: string;
    };

    const payload = {
      cardNumber: this.stripSpaces(formValue.cardNumber),
      expiry: formValue.expiry,
      cvv: formValue.cvv,
      cardHolder: formValue.cardHolder.trim(),
      amount: parseFloat(formValue.amount),
      cardType: this.detectedCard?.name ?? 'Unknown',
    };

    // Replace with actual API call
    console.log('Payment submitted:', payload);
  }
}


