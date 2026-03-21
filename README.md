## Credit Card Payment Component — General Guide

**Date:** March 20, 2026

---

### Features

| Feature | Implementation |
|---------|---------------|
| **Card type detection** | Real-time detection of Visa, Mastercard, Amex, Discover, Diners Club, JCB based on card number prefix |
| **Card number validation** | Luhn algorithm + length check per card type |
| **Auto-format card number** | Spaces inserted automatically (4-4-4-4 for most, 4-6-5 for Amex) |
| **Dynamic CVV label** | Shows "CVV" (Visa), "CVC" (Mastercard), "CID" (Amex/Discover) with correct max length (3 or 4) |
| **Expiry auto-format** | User types `0225` → auto-formatted to `02/25`, no manual `/` needed |
| **Cardholder name validation** | Required, min 2 chars, letters/spaces/hyphens/apostrophes only |
| **Amount validation** | Positive number, max 999,999.99, up to 2 decimal places |
| **Submit gating** | Button disabled until every field passes validation |

---

### Files

```
credit-card-payment-example/
├── credit-card-payment.component.ts      ← Component logic, validators, formatting
├── credit-card-payment.component.html    ← Template with reactive form
├── credit-card-payment.component.scss    ← Styles
├── credit-card-payment.module.ts         ← NgModule (import ReactiveFormsModule)
└── credit-card-payment-general-guide.md  ← This file
```

---

### Usage

```typescript
// In your feature module
import { CreditCardPaymentModule } from './credit-card-payment-example/credit-card-payment.module';

@NgModule({
  imports: [CreditCardPaymentModule],
})
export class YourFeatureModule {}
```

```html
<!-- In your template -->
<app-credit-card-payment></app-credit-card-payment>
```

---

### Card Type Detection Rules

| Card | Prefix Pattern | Length | CVV Label | CVV Digits | Grouping |
|------|---------------|--------|-----------|------------|----------|
| Visa | `4` | 16 | CVV | 3 | 4-4-4-4 |
| Mastercard | `51-55`, `22-27` | 16 | CVC | 3 | 4-4-4-4 |
| Amex | `34`, `37` | 15 | CID | 4 | 4-6-5 |
| Discover | `6011`, `65`, `644-649` | 16 | CID | 3 | 4-4-4-4 |
| Diners Club | `300-305`, `36`, `38` | 14 | CVV | 3 | 4-6-4 |
| JCB | `2131`, `1800`, `35` | 16 | CVV | 3 | 4-4-4-4 |

---

### Luhn Algorithm (Card Number Validation)

The [Luhn algorithm](https://en.wikipedia.org/wiki/Luhn_algorithm) validates card numbers:

1. Starting from the **rightmost digit**, double every **second** digit.
2. If doubling produces a number > 9, subtract 9.
3. Sum all digits.
4. If total modulo 10 === 0, the number is valid.

```typescript
private luhnCheck(digits: string): boolean {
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
```

**Test card numbers** (pass Luhn, safe for testing):
- Visa: `4111 1111 1111 1111`
- Mastercard: `5500 0000 0000 0004`
- Amex: `3400 000000 00009`
- Discover: `6011 0000 0000 0004`

---

### Expiry Date Auto-Format

User only types digits — the `/` is inserted automatically:

```typescript
onExpiryInput(event: Event): void {
  const input: HTMLInputElement = event.target as HTMLInputElement;
  let digits: string = input.value.replace(/\D/g, '').substring(0, 4);

  // Clamp to valid month
  if (digits.length >= 2) {
    let month: number = parseInt(digits.substring(0, 2), 10);
    if (month > 12) { month = 12; }
    if (month < 1)  { month = 1; }
    digits = month.toString().padStart(2, '0') + digits.substring(2);
  }

  let formatted: string = digits;
  if (digits.length > 2) {
    formatted = digits.substring(0, 2) + '/' + digits.substring(2);
  }
  // update input and form control
}
```

The validator also rejects expired dates by comparing against the current date.

