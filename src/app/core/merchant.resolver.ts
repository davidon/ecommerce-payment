/**
 * Merchant Resolver — Resolves merchant from :merchantSlug route param
 *
 * Runs before any child route component loads. Looks up the merchant
 * by slug and sets it as active in MerchantService. If the slug is
 * invalid, redirects to the merchant selection page.
 */

import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { Merchant } from '../models/merchant.model';
import { MerchantService } from '../services/merchant.service';

export const merchantResolver: ResolveFn<Merchant | null> = (route) => {
  const merchantService = inject(MerchantService);
  const router = inject(Router);
  const slug = route.paramMap.get('merchantSlug');

  if (!slug) {
    router.navigate(['/']);
    return null;
  }

  const merchant = merchantService.getMerchantBySlug(slug);
  if (!merchant) {
    router.navigate(['/']);
    return null;
  }

  merchantService.setActiveMerchant(merchant);
  return merchant;
};
