/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Merchant Model — Multi-Merchant Architecture
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Each merchant has its own:
 *   - Login page and user base
 *   - Product catalogue
 *   - Shopping cart, checkout, and order history
 *   - Branding (name, logo, primary colour)
 *
 * Routes are prefixed with /m/:merchantSlug/ so each merchant operates
 * independently under the same Angular app.
 *
 * Admin users access /admin/ routes to manage merchants and their shops.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { InjectionToken } from '@angular/core';
import { Product } from './product.model';

/**
 * Represents a merchant (tenant) in the multi-merchant system.
 * Each merchant has its own branding, products, and user base.
 */
export interface Merchant {
  id: number;
  slug: string;             // URL-friendly identifier: /m/nutrivita/shop
  name: string;             // Display name: "NutriVita"
  description: string;      // Short description
  logo: string;             // Emoji or URL for logo
  primaryColor: string;     // CSS colour for branding
  active: boolean;          // Admin can deactivate a merchant
  ownerUsername: string;     // Username of the merchant owner (role: 'merchant')
  products: Product[];      // Merchant-specific product catalogue
}

/**
 * InjectionToken for the active merchant — set by MerchantResolver
 * and consumed by components within the /m/:merchantSlug/ routes.
 */
export const ACTIVE_MERCHANT = new InjectionToken<Merchant>('ActiveMerchant');

/**
 * Sample merchants — in production these would come from an API.
 */
export const SAMPLE_MERCHANTS: Merchant[] = [
  {
    id: 1,
    slug: 'nutrivita',
    name: 'NutriVita',
    description: 'Cheapest vitamins, supplements & OTC health products',
    logo: '💊',
    primaryColor: '#2ecc71',
    active: true,
    ownerUsername: 'nutrivita',
    products: [
      {
        id: 1, name: 'Vitamin D3 5000 IU',
        description: 'High-potency sunshine vitamin for immune support & bone health, 360 softgels',
        price: 9.99, image: '☀️', category: 'Vitamins', inStock: true,
      },
      {
        id: 2, name: 'Omega-3 Fish Oil 1000mg',
        description: 'Triple-strength EPA/DHA for heart & brain health, 120 softgels',
        price: 14.99, image: '🐟', category: 'Supplements', inStock: true,
      },
      {
        id: 3, name: 'Daily Multivitamin',
        description: 'Complete A-Z multivitamin with iron, zinc & B-complex, 365 tablets',
        price: 12.49, image: '💊', category: 'Vitamins', inStock: true,
      },
      {
        id: 4, name: 'Probiotic 50 Billion CFU',
        description: '16-strain shelf-stable probiotic for digestive & gut health, 60 capsules',
        price: 19.99, image: '🦠', category: 'Supplements', inStock: true,
      },
      {
        id: 5, name: 'Zinc 50mg + Vitamin C',
        description: 'Immune defense combo — chelated zinc with 1000mg Vitamin C, 120 capsules',
        price: 7.99, image: '🛡️', category: 'OTC Health', inStock: true,
      },
      {
        id: 6, name: 'Magnesium Glycinate 400mg',
        description: 'Highly absorbable magnesium for sleep, muscle recovery & relaxation, 180 capsules',
        price: 16.99, image: '🌙', category: 'Supplements', inStock: false,
      },
    ],
  },
  {
    id: 2,
    slug: 'fitfuel',
    name: 'FitFuel',
    description: 'Premium sports nutrition & performance supplements',
    logo: '🏋️',
    primaryColor: '#e74c3c',
    active: true,
    ownerUsername: 'fitfuel',
    products: [
      {
        id: 101, name: 'Whey Protein Isolate 2lb',
        description: '25g protein per scoop, grass-fed, low-carb chocolate flavour',
        price: 34.99, image: '💪', category: 'Protein', inStock: true,
      },
      {
        id: 102, name: 'Pre-Workout Ignite',
        description: '300mg caffeine, beta-alanine, citrulline for explosive energy',
        price: 29.99, image: '⚡', category: 'Pre-Workout', inStock: true,
      },
      {
        id: 103, name: 'BCAA Recovery 30 servings',
        description: '2:1:1 ratio branch-chain amino acids, tropical punch flavour',
        price: 22.99, image: '🔄', category: 'Recovery', inStock: true,
      },
      {
        id: 104, name: 'Creatine Monohydrate 500g',
        description: 'Micronised, unflavoured, 100 servings for strength & power',
        price: 19.99, image: '🏆', category: 'Performance', inStock: true,
      },
      {
        id: 105, name: 'Mass Gainer 5lb',
        description: '1250 calories, 50g protein per serving, cookies & cream',
        price: 44.99, image: '📈', category: 'Protein', inStock: true,
      },
      {
        id: 106, name: 'Electrolyte Hydration Mix',
        description: 'Zero sugar, sodium/potassium/magnesium blend, 60 sticks',
        price: 24.99, image: '💧', category: 'Recovery', inStock: false,
      },
    ],
  },
  {
    id: 3,
    slug: 'herbalzen',
    name: 'HerbalZen',
    description: 'Natural herbal remedies & wellness teas',
    logo: '🌿',
    primaryColor: '#27ae60',
    active: true,
    ownerUsername: 'herbalzen',
    products: [
      {
        id: 201, name: 'Ashwagandha KSM-66 600mg',
        description: 'Clinically studied adaptogen for stress relief & focus, 90 capsules',
        price: 18.99, image: '🧘', category: 'Adaptogens', inStock: true,
      },
      {
        id: 202, name: 'Turmeric Curcumin with BioPerine',
        description: '1500mg turmeric + 15mg BioPerine for joint & inflammation support',
        price: 15.99, image: '🟡', category: 'Anti-Inflammatory', inStock: true,
      },
      {
        id: 203, name: 'Chamomile & Lavender Sleep Tea',
        description: '100% organic, caffeine-free nighttime blend, 40 bags',
        price: 8.99, image: '🍵', category: 'Teas', inStock: true,
      },
      {
        id: 204, name: 'Elderberry Immune Syrup',
        description: 'Organic sambucus elderberry extract with honey & zinc, 8oz',
        price: 14.99, image: '🫐', category: 'Immune', inStock: true,
      },
      {
        id: 205, name: 'Valerian Root 500mg',
        description: 'Traditional herbal sleep aid, non-habit-forming, 120 capsules',
        price: 11.99, image: '🌙', category: 'Sleep', inStock: true,
      },
    ],
  },
];
