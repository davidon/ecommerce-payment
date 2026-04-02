/**
 * Merchant Select Component — Landing page listing all active merchants.
 * Users choose a merchant to enter their shop.
 */

import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { MerchantService } from '../services/merchant.service';
import { Merchant } from '../models/merchant.model';

@Component({
  selector: 'app-merchant-select',
  templateUrl: './merchant-select.component.html',
  styleUrls: ['./merchant-select.component.scss'],
  standalone: false,
})
export class MerchantSelectComponent {
  merchants$: Observable<Merchant[]>;

  constructor(private merchantService: MerchantService) {
    this.merchants$ = this.merchantService.merchants$.pipe(
      map(merchants => merchants.filter(m => m.active))
    );
  }

  trackByMerchant(_: number, merchant: Merchant): number {
    return merchant.id;
  }
}
