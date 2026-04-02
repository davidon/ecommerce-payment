import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { from } from 'rxjs';

import { PromoCodeService } from './promo-code.service';

describe('PromoCodeService', () => {
  let service: PromoCodeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PromoCodeService],
    });

    service = TestBed.inject(PromoCodeService);
  });

  // Q144: fakeAsync + tick for deterministic async validator timing.
  it('validates a valid promo code after async delay', fakeAsync(() => {
    const validator = service.validatePromoCode();
    const control = new FormControl('SAVE10');

    let result: any = 'not-called';
    from(validator(control)).subscribe((errors: any) => {
      result = errors;
    });

    expect(result).toBe('not-called');
    tick(600);
    expect(result).toBeNull();
    expect(service.getPromoResult(control)?.label).toBe('10% Off');
  }));

  it('returns invalidPromo for unknown code', fakeAsync(() => {
    const validator = service.validatePromoCode();
    const control = new FormControl('UNKNOWN1');

    let result: any = null;
    from(validator(control)).subscribe((errors: any) => {
      result = errors;
    });

    tick(600);
    expect(result).toEqual({ invalidPromo: true });
  }));

  it('returns expiredPromo for expired code', fakeAsync(() => {
    const validator = service.validatePromoCode();
    const control = new FormControl('EXPIRED');

    let result: any = null;
    from(validator(control)).subscribe((errors: any) => {
      result = errors;
    });

    tick(600);
    expect(result).toEqual({ expiredPromo: true });
  }));
});
