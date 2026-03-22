/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Shipping Address Model
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Defines the data structure for the checkout form's shipping address.
 *   Used by CheckoutComponent's Reactive Form (Q41-Q50) and stored in
 *   PaymentStateService (Q38 BehaviorSubject) for cross-component access.
 *
 * Angular Concepts Demonstrated:
 *   - Q78 (Typed interfaces):  Strong typing ensures the checkout form
 *     and confirmation page agree on the address shape.
 *   - Q42 (FormBuilder):  CheckoutComponent maps this interface to a
 *     FormGroup with validators for each field.
 *   - Q50 (Cross-field validator):  The postal code format changes based
 *     on the selected country — US requires 5-digit ZIP, CA requires
 *     A1A 1A1 format, etc.
 *
 * Architecture:
 *   CheckoutComponent → fills this data → PaymentStateService stores it
 *   → PaymentConfirmationComponent reads it for the receipt display.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * Shipping address collected during checkout.
 * All fields except addressLine2 are required.
 */
export interface ShippingAddress {
  fullName: string;         // Recipient's full name
  addressLine1: string;     // Street address, P.O. box, company name
  addressLine2: string;     // Apartment, suite, unit, building, floor
  city: string;             // City / Town
  state: string;            // State / Province / Region
  postalCode: string;       // ZIP / Postal code (format depends on country)
  country: string;          // Country code (e.g. 'US', 'CA', 'GB')
  phone: string;            // Contact phone number
  email: string;            // Email for order confirmation
}

/**
 * Country options for the checkout country dropdown.
 * Each entry has a code (used as form value) and a display label.
 *
 * In a production app, this list would come from an API (Q71) or
 * a dedicated i18n service. Here it's a static array for simplicity.
 */
export interface CountryOption {
  code: string;             // ISO 3166-1 alpha-2 code
  name: string;             // Display name
  postalCodePattern: RegExp; // Validation pattern for postal code (Q43)
  postalCodeHint: string;   // Placeholder/hint for the postal code input
}

/**
 * Supported countries with their postal code validation patterns.
 * Used by CheckoutComponent to dynamically swap validators (Q49)
 * when the user changes the country dropdown.
 */
export const SUPPORTED_COUNTRIES: CountryOption[] = [
  {
    code: 'US',
    name: 'United States',
    postalCodePattern: /^\d{5}(-\d{4})?$/,    // 12345 or 12345-6789
    postalCodeHint: '12345',
  },
  {
    code: 'CA',
    name: 'Canada',
    postalCodePattern: /^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/,  // A1A 1A1
    postalCodeHint: 'A1A 1A1',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    postalCodePattern: /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s?\d[A-Za-z]{2}$/,  // SW1A 1AA
    postalCodeHint: 'SW1A 1AA',
  },
  {
    code: 'AU',
    name: 'Australia',
    postalCodePattern: /^\d{4}$/,              // 2000
    postalCodeHint: '2000',
  },
  {
    code: 'DE',
    name: 'Germany',
    postalCodePattern: /^\d{5}$/,              // 10115
    postalCodeHint: '10115',
  },
  {
    code: 'JP',
    name: 'Japan',
    postalCodePattern: /^\d{3}-?\d{4}$/,       // 100-0001
    postalCodeHint: '100-0001',
  },
];
