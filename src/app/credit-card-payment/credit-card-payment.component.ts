/**
 * ═══════════════════════════════════════════════════════════════════
 * CreditCardPaymentComponent — Step 3 of the 5-page checkout flow
 * ═══════════════════════════════════════════════════════════════════
 *
 * FEATURE: Collects and validates credit card details (number, expiry,
 *          CVV, amount), auto-detects card type, and submits payment.
 *
 * ANGULAR CONCEPTS DEMONSTRATED (Q&A references):
 * ───────────────────────────────────────────────────────────────────
 *  Q1  — Component basics: @Component decorator with selector, template, styles
 *  Q3  — Lifecycle hooks: OnInit to build the form & pre-fill cart total
 *  Q4  — Constructor DI: FormBuilder, PaymentStateService, CartService injected
 *  Q7  — Property binding: [value], [maxlength], [disabled] in template
 *  Q8  — Event binding: (input), (blur), (submit), (cardTypeChange)
 *  Q10 — Two-way binding: reactive form controls bind model ↔ view
 *  Q13 — *ngIf: conditional error messages, detected card type display
 *  Q14 — ngClass / ngStyle: card-type radio highlight, error field styling
 *  Q15 — *ngFor: iterating card types passed to child component
 *  Q17 — Pipe: currencyFormat pipe used in step-navigator wrapper
 *  Q25 — Attribute directive: appHighlight on elements in template
 *  Q34 — DI / InjectionToken: CartService provided via root; ORDER_CONFIG token
 *  Q41 — Reactive Forms: FormGroup built with FormBuilder.group()
 *  Q42 — FormBuilder: this.fb.group({ ... }) with validators
 *  Q43 — Validators: required, minLength, maxLength, pattern
 *  Q44 — Custom validator: luhnValidator(), expiryDateValidator()
 *  Q46 — Form control access: this.form.get('cardNumber')
 *  Q47 — Dirty/touched/pristine: used to show errors only after interaction
 *  Q48 — Error display: conditional *ngIf on control.errors
 *  Q51 — BehaviorSubject: PaymentStateService drives multi-page state
 *  Q54 — Service communication: PaymentStateService shared across pages
 *  Q82 — Immutable state: spread operator for immutable updates in CartService
 *  Q85 — trackBy: used in child card-type-selector for *ngFor optimisation
 *  Q88 — OnDestroy cleanup: step-navigator and confirmation use takeUntil
 *  Q90 — ngOnChanges: step-navigator reacts to @Input changes
 * ───────────────────────────────────────────────────────────────────
 */
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Subject } from 'rxjs';
import { exhaustMap, takeUntil, tap } from 'rxjs/operators';
import { PaymentStateService, PaymentData } from './payment-state.service';
import { CartService } from '../services/cart.service';

/**
 * Represents a supported credit/debit card type with its detection pattern,
 * CVV naming convention, digit grouping for display, and expected lengths.
 */
export interface CardType {
  name: string;              // Display name (e.g. "Visa", "Amex")
  pattern: RegExp;           // Regex to match card number prefix
  cvvName: string;           // Label for security code: CVV, CVC, or CID
  cvvLength: number;         // Expected CVV digit count (3 or 4)
  cardNumberGrouping: number[]; // Digit grouping for display (e.g. [4,6,5] for Amex)
  maxLength: number;         // Total expected digit count for this card type
}

/**
 * All supported card types ordered by specificity — more specific prefixes first
 * so that Amex (3[47]) is checked before a generic "3x" pattern, etc.
 */
export const CARD_TYPES: CardType[] = [
  {
    name: 'Amex',
    pattern: /^3[47]/,        // Starts with 34 or 37
    cvvName: 'CID',
    cvvLength: 4,             // Amex uses 4-digit CID
    cardNumberGrouping: [4, 6, 5],  // 4-6-5 grouping
    maxLength: 15,
  },
  {
    name: 'Visa',
    pattern: /^4/,            // Starts with 4
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Mastercard',
    pattern: /^(5[1-5]|2[2-7])/,  // Starts with 51-55 or 22-27
    cvvName: 'CVC',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Discover',
    pattern: /^(6011|65|64[4-9])/,  // Starts with 6011, 65, or 644-649
    cvvName: 'CID',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'Diners Club',
    pattern: /^(30[0-5]|36|38)/,  // Starts with 300-305, 36, or 38
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 6, 4],
    maxLength: 14,
  },
  {
    name: 'JCB',
    pattern: /^(2131|1800|35)/,  // Starts with 2131, 1800, or 35
    cvvName: 'CVV',
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
  {
    name: 'UnionPay',
    pattern: /^62/,              // Starts with 62
    cvvName: 'CVN',              // Card Verification Number
    cvvLength: 3,
    cardNumberGrouping: [4, 4, 4, 4],
    maxLength: 16,
  },
];

/** Maximum number of name parts allowed: first, middle, last */
const MAX_NAME_PARTS: number = 3;

/** Amount thresholds */
const AMOUNT_CONFIRM_THRESHOLD: number = 1_000_000;       // $1 million — requires confirmation
const AMOUNT_HARD_MAX: number = 1_000_000_000_000;         // $1 trillion — absolute cap

@Component({
  selector: 'app-credit-card-payment',
  templateUrl: './credit-card-payment.component.html',
  styleUrls: ['./credit-card-payment.component.scss'],
  standalone: false,
})
export class CreditCardPaymentComponent implements OnInit, OnDestroy {
  paymentForm!: FormGroup;
  detectedCard: CardType | null = null;

  /** All supported card types — exposed for the radio button list in the template */
  cardTypes: CardType[] = CARD_TYPES;

  /**
   * The currently selected card type from the radio buttons.
   * Set randomly on init; updated automatically when card number input determines a type.
   */
  selectedCardType: CardType | null = null;

  /**
   * Whether the card type radio buttons should be disabled.
   * True when a manually typed card number is complete and valid (Luhn passes).
   */
  cardTypeRadiosDisabled: boolean = false;

  /**
   * Tracks whether the card number field has been blurred at least once.
   * Length/Luhn errors are only shown after blur, not while the user is still typing.
   */
  cardNumberBlurred: boolean = false;

  /**
   * Stores the rejected card number digits when blur clears an unrecognizable number.
   * Shown in the error message so the user knows what was wrong.
   */
  rejectedCardNumber: string = '';

  /**
   * Whether the user has explicitly confirmed a large amount (> $1 million).
   * Reset to false whenever the amount value changes.
   */
  amountConfirmed: boolean = false;

  /**
   * Stores the rejected expiry date when blur clears an expired date.
   * Shown in the error message so the user sees which date was rejected.
   */
  rejectedExpiry: string = '';

  /**
   * When true, shows a confirmation prompt for amounts exceeding $1 million.
   * The user must click "Confirm" to proceed.
   */
  showAmountConfirmation: boolean = false;

  /**
   * Q119 (exhaustMap): Submit de-duplication via Subject.
   *
   * CONCEPT:
   *   exhaustMap ignores new emissions while a previous inner Observable is still
   *   active. This prevents duplicate payment submissions when users double-click
   *   the submit button — the second click is silently dropped.
   *
   *   vs. switchMap: cancels the previous request (bad for payments — could leave
   *       the server in an inconsistent state where the charge went through)
   *   vs. concatMap: queues all clicks (bad — would submit payment multiple times)
   *   vs. mergeMap: runs all in parallel (worst — concurrent duplicate charges)
   *
   *   exhaustMap is the ONLY correct choice for payment submissions because:
   *     1. It doesn't cancel in-flight requests (charge safety)
   *     2. It doesn't queue duplicate requests (no double charges)
   *     3. It silently ignores rapid clicks until the first completes
   */
  private submit$ = new Subject<PaymentData>();
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private paymentState: PaymentStateService,
    private cartService: CartService,
  ) {}

  ngOnInit(): void {
    // Q119: Wire up exhaustMap submit pipeline.
    // Each emission from submit$ triggers the payment submission.
    // exhaustMap ensures only one submission is in flight at a time —
    // rapid button clicks while processing are silently ignored.
    this.submit$.pipe(
      exhaustMap((payload) => {
        this.paymentState.submitPayment(payload);
        // submitPayment is synchronous (updates BehaviorSubject and navigates to processing).
        // In production with real HTTP, this would be:
        //   return this.paymentHttpService.createPayment(payload).pipe(
        //     catchError(err => { this.showError(err); return EMPTY; })
        //   );
        // The exhaustMap would then block further submissions until the HTTP call completes.
        return [payload];  // emit once to complete the inner observable
      }),
      takeUntil(this.destroy$),
    ).subscribe();

    // Pick a random card type on load
    this.selectedCardType = CARD_TYPES[Math.floor(Math.random() * CARD_TYPES.length)];
    this.detectedCard = this.selectedCardType;

    // Generate a valid dummy card number for the randomly selected type
    const dummyNumber: string = this.generateDummyCardNumber(this.selectedCardType);
    const formatted: string = this.formatByGrouping(dummyNumber, this.selectedCardType.cardNumberGrouping);

    this.paymentForm = this.fb.group({
      // Card number: pre-filled with a valid dummy number for the random card type
      cardNumber: [formatted, [Validators.required, this.validateCardNumber.bind(this)]],
      // Expiry: required + custom validator (MM/YY format, not expired)
      expiry: ['', [Validators.required, this.validateExpiry.bind(this)]],
      // CVV: required + dynamic pattern validator (3 or 4 digits depending on card)
      cvv: ['', [Validators.required]],
      // Cardholder name: required, min 2 chars, letters/spaces/hyphens/apostrophes only,
      // max 3 words (first, middle, last)
      cardHolder: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.pattern(/^[a-zA-Z\s\-']+$/),
        this.validateNameWordCount.bind(this),
      ]],
      // Amount: pre-filled from cart total, with custom validator
      amount: [this.getCartTotal(), [Validators.required, this.validateAmount.bind(this)]],
    });

    // Set initial CVV validators based on the pre-selected card type
    this.updateCvvValidators();
  }

  /** Get the cart total as a string for form pre-fill */
  private getCartTotal(): string {
    const total = this.cartService.getCurrentTotal();
    return total > 0 ? total.toFixed(2) : '';
  }

  /** Navigate back to checkout step */
  goBackToCheckout(): void {
    this.paymentState.goToStep('checkout');
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Card Number ───────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /** Strip all non-digit characters from a string */
  private stripSpaces(value: string): string {
    return value.replace(/\D/g, '');
  }

  /**
   * Detect card type from the leading digits of the card number.
   * Returns the first matching CardType or null if no match.
   */
  detectCardType(digits: string): CardType | null {
    if (!digits) { return null; }
    return CARD_TYPES.find((card: CardType) => card.pattern.test(digits)) ?? null;
  }

  /**
   * Called on every keystroke in the card number field.
   * - Strips non-digits and trims to max length for the detected card type
   * - Auto-formats with spaces based on card grouping (e.g. 4-4-4-4 or 4-6-5)
   * - Detects card type and updates CVV validators accordingly
   * - Blocks further input once the card number reaches its max digit count
   * - Disables card type radios when a complete valid number is entered;
   *   re-enables them when the number is cleared or becomes incomplete
   */
  onCardNumberInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    const digits: string = this.stripSpaces(input.value);

    // Clear any previously rejected card number error when user starts typing again
    this.rejectedCardNumber = '';

    // Detect card type from current digits
    this.detectedCard = this.detectCardType(digits);

    // Trim to max allowed digits for this card type (default 16)
    const maxLen: number = this.detectedCard?.maxLength ?? 16;
    const trimmed: string = digits.substring(0, maxLen);

    // Format by grouping pattern (e.g. [4,6,5] for Amex → "XXXX XXXXXX XXXXX")
    const grouping: number[] = this.detectedCard?.cardNumberGrouping ?? [4, 4, 4, 4];
    const formatted: string = this.formatByGrouping(trimmed, grouping);

    // Update form value without emitting to avoid infinite loop
    this.paymentForm.controls['cardNumber'].setValue(formatted, { emitEvent: false });
    // Also sync the DOM input to show formatted value
    input.value = formatted;

    // Update CVV validators when card type changes (e.g. 3 → 4 digits for Amex)
    this.updateCvvValidators();

    // If the card number is empty, re-enable radios and keep current selection
    if (!digits) {
      this.cardTypeRadiosDisabled = false;
      return;
    }

    // If a complete valid card number is entered (correct length + Luhn passes),
    // lock the card type radios to the detected type
    if (this.detectedCard && trimmed.length === this.detectedCard.maxLength && this.luhnCheck(trimmed)) {
      this.selectedCardType = this.detectedCard;
      this.cardTypeRadiosDisabled = true;
    } else {
      // Number is incomplete or invalid — keep radios enabled
      this.cardTypeRadiosDisabled = false;
      // If card type is detectable from prefix, update the radio selection
      if (this.detectedCard) {
        this.selectedCardType = this.detectedCard;
      }
    }
  }

  /**
   * Called when the card number field loses focus. Handles two blur scenarios:
   *
   * 1. Number can't determine card type (no prefix match):
   *    → Clear the input, deselect card type radios, show error with the rejected number.
   *
   * 2. Number determines card type but is still invalid (e.g. too short, fails Luhn):
   *    → Keep the number in the input, show error without the number.
   */
  onCardNumberBlur(): void {
    this.cardNumberBlurred = true;
    this.paymentForm.controls['cardNumber'].markAsTouched();

    const digits: string = this.stripSpaces(this.paymentForm.controls['cardNumber'].value || '');

    // If empty, nothing to validate on blur
    if (!digits) { return; }

    const detectedType: CardType | null = this.detectCardType(digits);

    if (!detectedType) {
      // Scenario 1: Can't determine card type from prefix — clear input, show error with rejected number
      this.rejectedCardNumber = digits;
      this.paymentForm.controls['cardNumber'].setValue('', { emitEvent: false });
      this.paymentForm.controls['cardNumber'].markAsDirty();
      this.detectedCard = null;
      this.selectedCardType = null;
      this.cardTypeRadiosDisabled = false;
    } else {
      // Scenario 2: Card type determined but number may still be invalid — keep the number
      this.rejectedCardNumber = '';
    }
  }

  /**
   * Group a string of digits by the given pattern.
   * Example: formatByGrouping("341234567890123", [4,6,5]) → "3412 345678 90123"
   */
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

  /**
   * Luhn algorithm — industry-standard checksum for card number validation.
   * 1. From the rightmost digit, double every second digit.
   * 2. If doubling gives > 9, subtract 9.
   * 3. Sum all digits. Valid if sum % 10 === 0.
   */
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

  /**
   * Card number form validator.
   * - Returns { required } if empty
   * - Returns { invalidLength } if digit count doesn't match expected length
   * - Returns { luhnFailed } if Luhn checksum fails (definitively wrong number)
   *
   * Note: invalidLength is only displayed in the template after blur,
   * so users aren't penalized while still typing.
   */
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

  // ═══════════════════════════════════════════════════════════
  // ─── Card Type Radio Buttons ───────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Called when the user manually selects a card type radio button.
   * Generates a new valid dummy card number for the selected type and fills the input.
   * Only works when radios are enabled (card number input is empty or not valid enough to lock).
   */
  onCardTypeChange(cardTypeName: string): void {
    const card: CardType | null = CARD_TYPES.find((c: CardType) => c.name === cardTypeName) ?? null;
    if (!card) { return; }

    this.selectedCardType = card;
    this.detectedCard = card;

    // Generate a new dummy card number for this type and fill the input
    const dummyNumber: string = this.generateDummyCardNumber(card);
    const formatted: string = this.formatByGrouping(dummyNumber, card.cardNumberGrouping);
    this.paymentForm.controls['cardNumber'].setValue(formatted, { emitEvent: false });

    // Clear any blur errors and update CVV validators
    this.rejectedCardNumber = '';
    this.cardNumberBlurred = false;
    this.updateCvvValidators();
  }

  /**
   * Generate a random valid dummy card number for the given card type.
   * Uses a known valid prefix, fills remaining digits randomly, then adjusts
   * the last digit to satisfy the Luhn checksum.
   */
  private generateDummyCardNumber(card: CardType): string {
    // Known valid prefixes for each card type (one per type)
    const prefixMap: Record<string, string> = {
      'Amex': '37',
      'Visa': '4',
      'Mastercard': '51',
      'Discover': '6011',
      'Diners Club': '300',
      'JCB': '35',
      'UnionPay': '62',
    };

    const prefix: string = prefixMap[card.name] || '4';
    const targetLength: number = card.maxLength;

    // Fill with random digits up to (targetLength - 1), leaving last digit for Luhn
    let digits: string = prefix;
    while (digits.length < targetLength - 1) {
      digits += Math.floor(Math.random() * 10).toString();
    }

    // Calculate the Luhn check digit to make the full number valid
    digits += this.calculateLuhnCheckDigit(digits);

    return digits;
  }

  /**
   * Calculate the check digit (last digit) that makes a partial card number
   * pass the Luhn algorithm. The input should be all digits except the last one.
   */
  private calculateLuhnCheckDigit(partialDigits: string): string {
    // Append a temporary '0' and run Luhn on the full number
    const digits: string = partialDigits + '0';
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
    // The check digit is (10 - (sum % 10)) % 10
    return ((10 - (sum % 10)) % 10).toString();
  }

  // ═══════════════════════════════════════════════════════════
  // ─── CVV ───────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Dynamically update CVV validators based on the detected card type.
   * Amex requires 4 digits (CID), all others require 3 digits (CVV/CVC).
   */
  private updateCvvValidators(): void {
    const cvvLength: number = this.detectedCard?.cvvLength ?? 3;
    const cvvControl: AbstractControl = this.paymentForm.controls['cvv'];
    cvvControl.setValidators([
      Validators.required,
      Validators.pattern(new RegExp(`^\\d{${cvvLength}}$`)),
    ]);
    cvvControl.updateValueAndValidity({ emitEvent: false });
  }

  /** Returns the CVV label for the currently detected card type (CVV, CVC, or CID) */
  get cvvLabel(): string {
    return this.detectedCard?.cvvName ?? 'CVV';
  }

  /** Returns the expected CVV digit count for the currently detected card type */
  get cvvMaxLength(): number {
    return this.detectedCard?.cvvLength ?? 3;
  }

  /**
   * Called on every keystroke in the CVV field.
   * Strips non-digits and enforces max length (3 or 4 depending on card type).
   * Blocks further input once the CVV reaches its expected length.
   */
  onCvvInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    input.value = input.value.replace(/\D/g, '').substring(0, this.cvvMaxLength);
    this.paymentForm.controls['cvv'].setValue(input.value, { emitEvent: false });
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Expiry Date ───────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Auto-format expiry as MM/YY — the user only types digits, the "/" is inserted
   * automatically. Clamps month to 01-12 range.
   * Blocks input once 4 digits (MM + YY) are entered.
   */
  onExpiryInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;
    // Strip non-digits, cap at 4 digits (MMYY)
    let digits: string = input.value.replace(/\D/g, '').substring(0, 4);

    // Clamp first two digits to valid month range (01-12)
    if (digits.length >= 2) {
      let month: number = parseInt(digits.substring(0, 2), 10);
      if (month > 12) { month = 12; }
      if (month < 1 && digits.length >= 2) { month = 1; }
      digits = month.toString().padStart(2, '0') + digits.substring(2);
    }

    // Auto-insert "/" after month digits
    let formatted: string = digits;
    if (digits.length > 2) {
      formatted = digits.substring(0, 2) + '/' + digits.substring(2);
    }

    this.paymentForm.controls['expiry'].setValue(formatted, { emitEvent: false });
    input.value = formatted;

    // Clear any previously rejected expiry when user starts typing again
    this.rejectedExpiry = '';
  }

  /**
   * Called when the expiry field loses focus.
   * If the entered date is expired, clears the input and stores the rejected
   * date so the error message can display it.
   */
  onExpiryBlur(): void {
    const value: string = this.paymentForm.controls['expiry'].value || '';
    const match: RegExpMatchArray | null = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) { return; }

    const month: number = parseInt(match[1], 10);
    const year: number = parseInt(match[2], 10) + 2000;
    const now: Date = new Date();
    const expiryDate: Date = new Date(year, month);

    if (expiryDate <= now) {
      // Store the rejected date for the error message, then clear the input
      this.rejectedExpiry = value;
      this.paymentForm.controls['expiry'].setValue('', { emitEvent: false });
      this.paymentForm.controls['expiry'].markAsDirty();
      this.paymentForm.controls['expiry'].markAsTouched();
    }
  }

  /**
   * Expiry date validator — checks:
   * - Format must be MM/YY
   * - Month must be 01-12
   * - Card must not be expired (compared to current month/year)
   */
  private validateExpiry(control: AbstractControl): ValidationErrors | null {
    const value: string = control.value || '';
    const match: RegExpMatchArray | null = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) { return { invalidFormat: true }; }

    const month: number = parseInt(match[1], 10);
    const year: number = parseInt(match[2], 10) + 2000;

    if (month < 1 || month > 12) { return { invalidMonth: true }; }

    // Compare to current date — card is valid through the last day of the expiry month
    const now: Date = new Date();
    const expiryDate: Date = new Date(year, month); // first day of NEXT month
    if (expiryDate <= now) { return { expired: true }; }

    return null;
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Cardholder Name ───────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Called on every keystroke in the cardholder name field.
   * - Strips digits and symbols (only letters, spaces, hyphens, apostrophes allowed)
   * - Limits to max 3 name parts (first, middle, last) — blocks additional spaces
   *   once 3 words are present
   */
  onCardHolderInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;

    // Strip any digits and disallowed symbols — keep only letters, spaces, hyphens, apostrophes
    let value: string = input.value.replace(/[^a-zA-Z\s\-']/g, '');

    // Enforce max 3 name parts: count the words and block additional spaces
    // after the third word is started. e.g. "John Michael Smith" → 3 words, no more spaces allowed.
    const words: string[] = value.trim().split(/\s+/);
    if (words.length > MAX_NAME_PARTS) {
      // Reconstruct with only the first 3 words, preserving what user typed within those words
      const trimmedWords: string[] = words.slice(0, MAX_NAME_PARTS);
      value = trimmedWords.join(' ');
    }

    input.value = value;
    this.paymentForm.controls['cardHolder'].setValue(value, { emitEvent: false });
  }

  /**
   * Validator that enforces max 3 name parts (first, middle, last).
   * Returns { tooManyNames } if more than 3 whitespace-separated words are present.
   */
  private validateNameWordCount(control: AbstractControl): ValidationErrors | null {
    const value: string = (control.value || '').trim();
    if (!value) { return null; } // let required validator handle empty
    const words: string[] = value.split(/\s+/);
    if (words.length > MAX_NAME_PARTS) {
      return { tooManyNames: true };
    }
    return null;
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Amount ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Amount form validator — checks:
   * - Must be a valid positive number
   * - No meaningless leading zeros (e.g. "007" → invalid; "0.50" → ok)
   * - Must not exceed $1 trillion (1,000,000,000,000)
   * - Amounts over $1 million require user confirmation via showAmountConfirmation
   */
  private validateAmount(control: AbstractControl): ValidationErrors | null {
    const raw: string = control.value || '';
    if (!raw) { return { required: true }; }

    // Reject leading zeros: "007", "00", "000.5" are invalid.
    // "0" alone or "0.xx" are valid.
    if (/^0\d/.test(raw)) {
      return { leadingZeros: true };
    }

    const value: number = parseFloat(raw);
    if (isNaN(value) || value <= 0) { return { invalidAmount: true }; }

    // Hard cap: $1 trillion
    if (value > AMOUNT_HARD_MAX) { return { amountTooLarge: true }; }

    // Soft cap: > $1 million requires explicit confirmation
    if (value > AMOUNT_CONFIRM_THRESHOLD && !this.amountConfirmed) {
      return { amountNeedsConfirmation: true };
    }

    return null;
  }

  /**
   * Called on every keystroke in the amount field.
   * - Strips everything except digits and decimal point
   * - Ensures only one decimal point with max 2 decimal places
   * - Strips meaningless leading zeros (e.g. "007" → "7", but "0.5" is kept)
   * - Resets amount confirmation if the value changes
   */
  onAmountInput(event: Event): void {
    const input: HTMLInputElement = event.target as HTMLInputElement;

    // Strip non-numeric characters except decimal point
    let value: string = input.value.replace(/[^\d.]/g, '');

    // Ensure only one decimal point, max 2 decimal places
    const dotIndex: number = value.indexOf('.');
    if (dotIndex !== -1) {
      // Remove duplicate dots and limit decimal places to 2
      value = value.substring(0, dotIndex + 1) + value.substring(dotIndex + 1).replace(/\./g, '');
      value = value.substring(0, dotIndex + 3);
    }

    // Strip meaningless leading zeros:
    // "007" → "7", "00.5" → "0.5", "0" → "0", "0.50" → "0.50"
    if (value.length > 1 && value.startsWith('0') && value[1] !== '.') {
      value = value.replace(/^0+/, '') || '0';
    }

    input.value = value;
    this.paymentForm.controls['amount'].setValue(value, { emitEvent: false });

    // Reset confirmation flag whenever the amount changes —
    // user must re-confirm if they edit a previously confirmed large amount
    this.amountConfirmed = false;
    this.showAmountConfirmation = false;
  }

  /**
   * Called when user clicks "Confirm" on the large-amount confirmation prompt.
   * Sets the confirmed flag and re-evaluates validation (which will now pass).
   */
  confirmLargeAmount(): void {
    this.amountConfirmed = true;
    this.showAmountConfirmation = false;
    // Re-run validation now that amountConfirmed is true
    this.paymentForm.controls['amount'].updateValueAndValidity({ emitEvent: false });
  }

  /**
   * Called when user clicks "Cancel" on the large-amount confirmation prompt.
   * Hides the confirmation prompt without confirming.
   */
  cancelLargeAmount(): void {
    this.showAmountConfirmation = false;
  }

  /**
   * Called from the template when the amount needs-confirmation error is shown.
   * Displays the confirmation dialog.
   */
  promptAmountConfirmation(): void {
    this.showAmountConfirmation = true;
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Submit ────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Handles form submission. Only proceeds if all validators pass.
   * Constructs a clean payload with stripped card number, trimmed name,
   * parsed amount, and detected card type.
   *
   * Q119 (exhaustMap): Instead of calling paymentState.submitPayment() directly,
   * we push the payload into submit$ Subject. The exhaustMap pipeline handles
   * de-duplication — if the user double-clicks, only the first click fires.
   */
  onSubmit(): void {
    if (this.paymentForm.invalid) { return; }

    const formValue = this.paymentForm.value as {
      cardNumber: string;
      expiry: string;
      cvv: string;
      cardHolder: string;
      amount: string;
    };

    const payload: PaymentData = {
      cardNumber: this.maskCardNumber(this.stripSpaces(formValue.cardNumber)),  // SECURITY: store MASKED only
      maskedCardNumber: this.maskCardNumber(this.stripSpaces(formValue.cardNumber)),
      expiry: formValue.expiry,
      cardHolder: formValue.cardHolder.trim(),
      amount: parseFloat(formValue.amount),
      cardType: this.detectedCard?.name ?? 'Unknown',
    };

    // Q119: Push into the exhaustMap pipeline instead of direct call.
    // If a previous submission is still in flight, this emission is ignored.
    this.submit$.next(payload);
  }

  /** Q116 (takeUntil): Clean up the exhaustMap subscription on destroy. */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Mask all but the last 4 digits of a card number for display.
   * e.g. "4111111111111111" → "**** **** **** 1111"
   */
  private maskCardNumber(digits: string): string {
    const last4: string = digits.slice(-4);
    const masked: string = digits.slice(0, -4).replace(/./g, '*');
    const full: string = masked + last4;
    // Group into chunks of 4 for readability
    return full.replace(/(.{4})/g, '$1 ').trim();
  }
}


