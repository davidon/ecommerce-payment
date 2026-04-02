/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Checkout Component — Shipping Address Form
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Collects shipping address information with comprehensive form validation.
 *   Demonstrates many Reactive Forms concepts from Q41-Q50 of the Angular
 *   Essentials Q&A guide.
 *
 * Angular Concepts Demonstrated:
 *   - Q41 (Reactive Forms vs Template-driven):
 *       Uses Reactive Forms (FormBuilder, FormGroup) for full TypeScript
 *       control over validation, dynamic validator changes, and testability.
 *       Template-driven forms use ngModel and are simpler but harder to test.
 *
 *   - Q42 (FormBuilder / FormGroup):
 *       FormBuilder.group() creates the address FormGroup with named controls,
 *       initial values, and validators. Each control maps to a field in the
 *       ShippingAddress interface.
 *
 *   - Q43 (Custom synchronous validator):
 *       validatePostalCode() checks the postal code format based on the
 *       currently selected country. Returns ValidationErrors or null.
 *
 *   - Q45 (markAsDirty / markAsTouched / markAsPristine):
 *       Used to control when errors are displayed. Errors only show after
 *       the field is touched (blurred) — same pattern as the payment form.
 *
 *   - Q47 (setValue / patchValue):
 *       patchValue() fills only some fields (e.g. pre-fill country).
 *       setValue() requires ALL fields — used sparingly.
 *
 *   - Q48 (valueChanges):
 *       Subscribes to the country control's valueChanges to dynamically
 *       update the postal code validator and placeholder (Q49).
 *
 *   - Q49 (Dynamic validators):
 *       When the country changes, postal code validators are swapped via
 *       setValidators() + updateValueAndValidity(). US → 5-digit ZIP,
 *       CA → A1A 1A1, GB → SW1A 1AA, etc.
 *
 *   - Q44 (Async validator):
 *       The promo code field uses PromoCodeService.validatePromoCode() as
 *       an AsyncValidatorFn that simulates a 600ms server check. While it
 *       runs the control shows status PENDING — the template shows a spinner.
 *
 *   - Q46 (FormArray):
 *       extraEmails FormArray lets users add more recipient email addresses
 *       dynamically. Each entry is a FormControl with Validators.email.
 *       addExtraEmail() pushes new controls; removeExtraEmail(i) removes them.
 *
 *   - Q50 (Cross-field validator):
 *       validateStateRequired() is a group-level validator that requires
 *       the state field when country is US or CA.
 *
 *   - Q4 (@ViewChild):
 *       Uses @ViewChild to access the first input element for auto-focus
 *       on component init.
 *
 *   - Q88 (@ViewChild with static):
 *       static: false (default) — resolved after first change detection.
 *       Used in ngAfterViewInit (not ngOnInit) because the element must
 *       be rendered first.
 *
 *   - Q10 (AfterViewInit lifecycle):
 *       ngAfterViewInit() is the earliest hook where @ViewChild references
 *       are available (when static: false).
 *
 *   - Q54 (takeUntil for cleanup):
 *       All manual subscriptions use pipe(takeUntil(this.destroy$)) for
 *       automatic cleanup on component destroy.
 *
 * Architecture:
 *   CheckoutComponent → fills ShippingAddress → PaymentStateService stores it
 *   → PaymentConfirmationComponent reads it for the receipt display.
 *   Step: 'checkout' in the PaymentStep flow (between cart and payment).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormArray,
  FormControl,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { ShippingAddress, CountryOption, SUPPORTED_COUNTRIES } from '../models/address.model';
import { PromoCodeService, PromoResult } from '../services/promo-code.service';
import { PaymentStateService } from '../credit-card-payment/payment-state.service';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,  // Q3, Q83
})
export class CheckoutComponent implements OnInit, OnDestroy, AfterViewInit {

  /** The checkout address form — created in ngOnInit via FormBuilder (Q42) */
  addressForm!: FormGroup;

  /** Available countries for the dropdown — from address model */
  countries: CountryOption[] = SUPPORTED_COUNTRIES;

  /** Currently selected country — drives postal code validation (Q49) */
  selectedCountry: CountryOption = SUPPORTED_COUNTRIES[0]; // Default: US

  /** Postal code placeholder — changes dynamically based on country (Q49) */
  postalCodeHint: string = SUPPORTED_COUNTRIES[0].postalCodeHint;

  /**
   * Q44: promo code validation result — populated by async validator after success.
   * Bound to the template as a discount badge when the code is VALID.
   */
  promoResult: PromoResult | null = null;

  /**
   * Q54 (takeUntil):
   * Destroy signal for automatic subscription cleanup.
   * All subscriptions pipe through takeUntil(this.destroy$).
   */
  private destroy$ = new Subject<void>();

  /**
   * Q4 / Q88 (@ViewChild):
   * Reference to the first input element for auto-focus.
   * static: false (default) means it's resolved in ngAfterViewInit,
   * NOT in ngOnInit. This is necessary because the element is inside
   * a form that might be conditionally rendered.
   */
  @ViewChild('fullNameInput') fullNameInput!: ElementRef<HTMLInputElement>;

  /**
   * Constructor — DI only (Q82).
   * Injects FormBuilder for reactive form creation (Q42),
   * CartService for order totals (Q31 singleton),
   * and PaymentStateService for step navigation.
   */
  constructor(
    private fb: FormBuilder,
    public cartService: CartService,
    private paymentState: PaymentStateService,
    private promoService: PromoCodeService,  // Q44: async validator factory
  ) {}

  /**
   * Q81 / Q82 (ngOnInit):
   * Creates the address form and sets up dynamic validation.
   * @Input() values would be available here (this component doesn't use any).
   */
  ngOnInit(): void {
    this.createForm();
    this.setupCountryChangeListener();
    this.watchPromoCode();
  }

  /**
   * Q10 / Q88 (AfterViewInit):
   * @ViewChild references are available here (when static: false).
   * Auto-focuses the first input field for better UX.
   */
  ngAfterViewInit(): void {
    // Q4: Access the native DOM element via @ViewChild + ElementRef
    if (this.fullNameInput) {
      this.fullNameInput.nativeElement.focus();
    }
  }

  /**
   * Q81 (ngOnDestroy):
   * Signals destroy$ to complete all takeUntil subscriptions (Q54).
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Form Setup (Q42) ─────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Creates the address form using FormBuilder (Q42).
   *
   * Each control: [initialValue, [syncValidators], [asyncValidators]]
   *
   * Q50 (Cross-field validator):
   *   validateStateRequired is applied at the GROUP level (not control level)
   *   because it needs to read multiple controls (country + state).
   */
  /**
   * Q46 (FormArray getter): typed access to the dynamic list of extra emails.
   * The `as FormArray` cast is needed because form.get() returns AbstractControl.
   */
  get extraEmails(): FormArray {
    return this.addressForm.get('extraEmails') as FormArray;
  }

  /**
   * Q46: push a new blank email control to the array.
   * Called by the "+ Add recipient" button in the template.
   */
  addExtraEmail(): void {
    this.extraEmails.push(
      new FormControl('', [Validators.required, Validators.email])
    );
  }

  /**
   * Q46: remove a recipient email at the given index.
   */
  removeExtraEmail(index: number): void {
    this.extraEmails.removeAt(index);
  }

  private createForm(): void {
    this.addressForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      addressLine1: ['', [Validators.required, Validators.minLength(5)]],
      addressLine2: [''],  // Optional — no validators
      city: ['', [Validators.required, Validators.minLength(2)]],
      state: ['', [Validators.required]],
      postalCode: ['', [
        Validators.required,
        this.validatePostalCode.bind(this),  // Q43: Custom validator
      ]],
      country: ['US', [Validators.required]],
      phone: ['', [
        Validators.required,
        Validators.pattern(/^[\d\s\-+()]{7,20}$/),  // Basic phone validation
      ]],
      email: ['', [
        Validators.required,
        Validators.email,  // Built-in email validator
      ]],

      /**
       * Q46 (FormArray): additional recipient emails (dynamic list).
       * Starts empty; user can add/remove entries via addExtraEmail()/removeExtraEmail().
       */
      extraEmails: this.fb.array([]),

      /**
       * Q44 (Async Validator): promo code with server-side validation.
       * Sync: pattern check (letters/digits, 4-12 chars).
       * Async: simulated server round-trip via PromoCodeService.
       * Control.status is PENDING while the async check runs.
       */
      promoCode: ['',
        [Validators.pattern(/^[A-Z0-9]{4,12}$/i)],                  // sync: format
        [this.promoService.validatePromoCode()],                      // async: server check
      ],
    }, {
      /**
       * Q50 (Cross-field validator):
       * Group-level validator — checks relationships between multiple controls.
       * validateStateRequired reads country + state to determine if state is needed.
       */
      validators: this.validateStateRequired,
    });
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Dynamic Validator Setup (Q48, Q49) ────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Q48 (valueChanges) + Q49 (Dynamic validators):
   * Subscribes to the country control's valueChanges observable.
   * When the country changes, swaps the postal code validator to match
   * the new country's format and updates the placeholder hint.
   *
   * Uses takeUntil(this.destroy$) for automatic cleanup (Q54).
   */
  /**
   * Q44: Watch the promo code control's statusChanges so once it reaches
   * VALID we can read the discount from the service and surface it in the UI.
   */
  private watchPromoCode(): void {
    this.addressForm.get('promoCode')!.statusChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((status) => {
        if (status === 'VALID') {
          const control = this.addressForm.get('promoCode')!;
          this.promoResult = this.promoService.getPromoResult(control);
        } else {
          this.promoResult = null;
        }
      });
  }

  private setupCountryChangeListener(): void {
    this.addressForm.controls['country'].valueChanges.pipe(
      takeUntil(this.destroy$),  // Q54: auto-unsubscribe on destroy
    ).subscribe((countryCode: string) => {
      // Find the selected country's config
      this.selectedCountry = this.countries.find(
        (c: CountryOption) => c.code === countryCode
      ) ?? this.countries[0];

      // Update postal code hint
      this.postalCodeHint = this.selectedCountry.postalCodeHint;

      /**
       * Q49 (setValidators + updateValueAndValidity):
       * Replace the postal code validators with the new country's pattern.
       * MUST call updateValueAndValidity() after changing validators —
       * otherwise the new validators won't take effect until the next
       * user interaction.
       */
      const postalControl = this.addressForm.controls['postalCode'];
      postalControl.setValidators([
        Validators.required,
        this.validatePostalCode.bind(this),
      ]);
      postalControl.updateValueAndValidity({ emitEvent: false });
    });
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Custom Validators (Q43, Q50) ─────────────────────────
  // ═══════════════════════════════════════════════════════════

  /**
   * Q43 (Custom synchronous validator):
   * Validates the postal code format based on the currently selected country.
   * Returns { invalidPostalCode: true } if the format doesn't match.
   *
   * This is a "parameterised" validator — it reads `this.selectedCountry`
   * from the component instance (why we use .bind(this) when registering).
   */
  private validatePostalCode(control: AbstractControl): ValidationErrors | null {
    const value = control.value || '';
    if (!value) { return null; } // Let required validator handle empty

    if (!this.selectedCountry.postalCodePattern.test(value)) {
      return { invalidPostalCode: true };
    }
    return null;
  }

  /**
   * Q50 (Cross-field validator):
   * Group-level validator that requires state/province for US and CA.
   * Applied at the FormGroup level (not individual control) because it
   * needs to read multiple controls.
   *
   * Returns { stateRequired: true } at the group level if state is empty
   * and country is US or CA.
   */
  private validateStateRequired(group: AbstractControl): ValidationErrors | null {
    const country = group.get('country')?.value;
    const state = group.get('state')?.value;

    if (['US', 'CA'].includes(country) && !state?.trim()) {
      return { stateRequired: true };
    }
    return null;
  }

  // ═══════════════════════════════════════════════════════════
  // ─── Navigation ────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════

  /** Navigate back to shopping cart */
  goBackToCart(): void {
    this.paymentState.goToStep('cart');
  }

  /**
   * Proceed to payment — validates form, stores address, advances step.
   *
   * Q45 (markAllAsTouched):
   * If the form is invalid, marks ALL controls as touched so error messages
   * appear for every invalid field (not just the ones the user interacted with).
   */
  proceedToPayment(): void {
    if (this.addressForm.invalid) {
      // Q45: Mark all controls as touched to trigger error display
      this.addressForm.markAllAsTouched();
      return;
    }

    // Extract form values as ShippingAddress interface
    const address: ShippingAddress = this.addressForm.value as ShippingAddress;

    // Store address in shared service for confirmation page
    this.paymentState.setShippingAddress(address);
    this.paymentState.goToStep('form');
  }

  /**
   * Helper: check if a specific control has errors and is touched.
   * Used in the template for cleaner error display logic.
   */
  hasError(controlName: string, errorName: string): boolean {
    const control = this.addressForm.get(controlName);
    return !!(control?.touched && control?.hasError(errorName));
  }
}
