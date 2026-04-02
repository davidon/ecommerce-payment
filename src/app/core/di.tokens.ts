import { InjectionToken } from '@angular/core';

import { OrderConfig } from '../models/product.model';

/**
 * Q35 (useExisting): app-wide notifier contract for checkout/cart UX events.
 */
export interface CheckoutNotifier {
  success(message: string, title?: string): void;
}

/**
 * Q34: InjectionToken for an interface token (interfaces do not exist at runtime).
 */
export const CHECKOUT_NOTIFIER = new InjectionToken<CheckoutNotifier>('CHECKOUT_NOTIFIER');

/**
 * Feature flags derived from order configuration.
 */
export interface CatalogFeatureFlags {
  showDeliveryHint: boolean;
  freeShippingThreshold: number;
}

/**
 * Q34/Q35: InjectionToken provided via useFactory in AppModule.
 */
export const CATALOG_FEATURE_FLAGS = new InjectionToken<CatalogFeatureFlags>('CATALOG_FEATURE_FLAGS');

/**
 * Q35 (useFactory): derive runtime flags from ORDER_CONFIG once at bootstrap.
 */
export function buildCatalogFeatureFlags(orderConfig: OrderConfig): CatalogFeatureFlags {
  return {
    showDeliveryHint: orderConfig.freeShippingThreshold > 0,
    freeShippingThreshold: orderConfig.freeShippingThreshold,
  };
}
