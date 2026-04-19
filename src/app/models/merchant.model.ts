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
      { id: 1, name: 'Vitamin D3 5000 IU', description: 'High-potency sunshine vitamin for immune support & bone health, 360 softgels', price: 9.99, image: 'assets/images/products/vitamin-d3.jpg', category: 'Vitamins', inStock: true },
      { id: 2, name: 'Omega-3 Fish Oil 1000mg', description: 'Triple-strength EPA/DHA for heart & brain health, 120 softgels', price: 14.99, image: 'assets/images/products/omega3-fish-oil.jpg', category: 'Supplements', inStock: true },
      { id: 3, name: 'Daily Multivitamin', description: 'Complete A-Z multivitamin with iron, zinc & B-complex, 365 tablets', price: 12.49, image: 'assets/images/products/daily-multivitamin.jpg', category: 'Vitamins', inStock: true },
      { id: 4, name: 'Probiotic 50 Billion CFU', description: '16-strain shelf-stable probiotic for digestive & gut health, 60 capsules', price: 19.99, image: 'assets/images/products/probiotic.jpg', category: 'Supplements', inStock: true },
      { id: 5, name: 'Zinc 50mg + Vitamin C', description: 'Immune defense combo — chelated zinc with 1000mg Vitamin C, 120 capsules', price: 7.99, image: 'assets/images/products/zinc-vitamin-c.jpg', category: 'OTC Health', inStock: true },
      { id: 6, name: 'Magnesium Glycinate 400mg', description: 'Highly absorbable magnesium for sleep, muscle recovery & relaxation, 180 capsules', price: 16.99, image: 'assets/images/products/magnesium.jpg', category: 'Supplements', inStock: false },
      { id: 7, name: 'Vitamin B12 Methylcobalamin 5000mcg', description: 'Active-form B12 for energy, brain function & nerve health, 120 lozenges', price: 11.99, image: 'assets/images/products/vitamin-b12.jpg', category: 'Vitamins', inStock: true },
      { id: 8, name: 'Vitamin C 1000mg Time-Release', description: 'Sustained-release ascorbic acid with rose hips for all-day immune support, 250 tablets', price: 13.49, image: 'assets/images/products/vitamin-c.jpg', category: 'Vitamins', inStock: true },
      { id: 9, name: 'Iron 65mg Ferrous Sulfate', description: 'High-absorption iron supplement for energy & red blood cell production, 180 tablets', price: 6.99, image: 'assets/images/products/iron-supplement.jpg', category: 'Minerals', inStock: true },
      { id: 10, name: 'Calcium + D3 600mg/1000IU', description: 'Bone-building calcium carbonate with D3 for absorption, 200 tablets', price: 8.99, image: 'assets/images/products/calcium-d3.jpg', category: 'Minerals', inStock: true },
      { id: 11, name: 'Biotin 10000mcg', description: 'Ultra-strength biotin for hair growth, skin & nail health, 120 softgels', price: 9.49, image: 'assets/images/products/biotin.jpg', category: 'Vitamins', inStock: true },
      { id: 12, name: 'CoQ10 200mg Ubiquinol', description: 'Active-form CoQ10 for heart health, cellular energy & antioxidant support, 60 softgels', price: 24.99, image: 'assets/images/products/coq10.jpg', category: 'Supplements', inStock: true },
      { id: 13, name: 'Melatonin 5mg Fast-Dissolve', description: 'Drug-free sleep aid, natural berry flavour, dissolves on tongue, 180 tablets', price: 5.99, image: 'assets/images/products/melatonin.jpg', category: 'OTC Health', inStock: true },
      { id: 14, name: 'Collagen Peptides Powder 20oz', description: 'Grass-fed type I & III collagen for joints, skin elasticity & gut lining, unflavoured', price: 21.99, image: 'assets/images/products/collagen-peptides.jpg', category: 'Supplements', inStock: false },
      { id: 15, name: 'Folic Acid 800mcg', description: 'Essential B-vitamin for prenatal health, DNA synthesis & cell growth, 250 tablets', price: 4.99, image: 'assets/images/products/folic-acid.jpg', category: 'Vitamins', inStock: true },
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
      { id: 101, name: 'Whey Protein Isolate 2lb', description: '25g protein per scoop, grass-fed, low-carb chocolate flavour', price: 34.99, image: 'assets/images/products/whey-protein.jpg', category: 'Protein', inStock: true },
      { id: 102, name: 'Pre-Workout Ignite', description: '300mg caffeine, beta-alanine, citrulline for explosive energy', price: 29.99, image: 'assets/images/products/pre-workout.jpg', category: 'Pre-Workout', inStock: true },
      { id: 103, name: 'BCAA Recovery 30 servings', description: '2:1:1 ratio branch-chain amino acids, tropical punch flavour', price: 22.99, image: 'assets/images/products/bcaa-recovery.jpg', category: 'Recovery', inStock: true },
      { id: 104, name: 'Creatine Monohydrate 500g', description: 'Micronised, unflavoured, 100 servings for strength & power', price: 19.99, image: 'assets/images/products/creatine.jpg', category: 'Performance', inStock: true },
      { id: 105, name: 'Mass Gainer 5lb', description: '1250 calories, 50g protein per serving, cookies & cream', price: 44.99, image: 'assets/images/products/mass-gainer.jpg', category: 'Protein', inStock: true },
      { id: 106, name: 'Electrolyte Hydration Mix', description: 'Zero sugar, sodium/potassium/magnesium blend, 60 sticks', price: 24.99, image: 'assets/images/products/electrolyte.jpg', category: 'Recovery', inStock: false },
      { id: 107, name: 'Casein Protein 2lb Slow-Release', description: 'Micellar casein for overnight muscle recovery, vanilla bean flavour', price: 32.99, image: 'assets/images/products/casein-protein.jpg', category: 'Protein', inStock: true },
      { id: 108, name: 'L-Glutamine Powder 500g', description: 'Fermented L-glutamine for gut health, immune support & muscle repair', price: 18.99, image: 'assets/images/products/l-glutamine.jpg', category: 'Recovery', inStock: true },
      { id: 109, name: 'Citrulline Malate 300g', description: 'Pump-boosting nitric oxide precursor, 6g per serving, 50 servings', price: 21.99, image: 'assets/images/products/citrulline.jpg', category: 'Performance', inStock: true },
      { id: 110, name: 'ZMA Night Recovery', description: 'Zinc, magnesium aspartate & B6 for testosterone support & deep sleep, 90 capsules', price: 16.99, image: 'assets/images/products/zma-recovery.jpg', category: 'Recovery', inStock: true },
      { id: 111, name: 'Plant Protein Blend 2lb', description: 'Pea, rice & hemp protein, 24g per scoop, chocolate peanut butter', price: 29.99, image: 'assets/images/products/plant-protein.jpg', category: 'Protein', inStock: true },
      { id: 112, name: 'Beta-Alanine 300g', description: 'Sustained-release beta-alanine for endurance & reduced fatigue, 100 servings', price: 15.99, image: 'assets/images/products/beta-alanine.jpg', category: 'Performance', inStock: true },
      { id: 113, name: 'Fish Oil Omega-3 Sports 120ct', description: 'High-EPA/DHA formula for joint recovery & inflammation, enteric-coated', price: 19.99, image: 'assets/images/products/fish-oil-sports.jpg', category: 'Recovery', inStock: true },
      { id: 114, name: 'Caffeine + L-Theanine 200/100mg', description: 'Smooth focus stack — energy without jitters, 120 capsules', price: 12.99, image: 'assets/images/products/caffeine-theanine.jpg', category: 'Pre-Workout', inStock: false },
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
      { id: 201, name: 'Ashwagandha KSM-66 600mg', description: 'Clinically studied adaptogen for stress relief & focus, 90 capsules', price: 18.99, image: 'assets/images/products/ashwagandha.jpg', category: 'Adaptogens', inStock: true },
      { id: 202, name: 'Turmeric Curcumin with BioPerine', description: '1500mg turmeric + 15mg BioPerine for joint & inflammation support', price: 15.99, image: 'assets/images/products/turmeric.jpg', category: 'Anti-Inflammatory', inStock: true },
      { id: 203, name: 'Chamomile & Lavender Sleep Tea', description: '100% organic, caffeine-free nighttime blend, 40 bags', price: 8.99, image: 'assets/images/products/chamomile-tea.jpg', category: 'Teas', inStock: true },
      { id: 204, name: 'Elderberry Immune Syrup', description: 'Organic sambucus elderberry extract with honey & zinc, 8oz', price: 14.99, image: 'assets/images/products/elderberry.jpg', category: 'Immune', inStock: true },
      { id: 205, name: 'Valerian Root 500mg', description: 'Traditional herbal sleep aid, non-habit-forming, 120 capsules', price: 11.99, image: 'assets/images/products/valerian-root.jpg', category: 'Sleep', inStock: true },
      { id: 206, name: 'Rhodiola Rosea 500mg', description: 'Arctic root adaptogen for stamina, mental clarity & stress resilience, 60 capsules', price: 16.99, image: 'assets/images/products/rhodiola.jpg', category: 'Adaptogens', inStock: true },
      { id: 207, name: 'Peppermint Digestive Tea', description: 'Organic peppermint leaf tea for bloating, IBS relief & digestion, 60 bags', price: 7.49, image: 'assets/images/products/peppermint-tea.jpg', category: 'Teas', inStock: true },
      { id: 208, name: 'Echinacea Purpurea 400mg', description: 'Cold & flu season immune booster, standardised extract, 120 capsules', price: 10.99, image: 'assets/images/products/echinacea.jpg', category: 'Immune', inStock: true },
      { id: 209, name: 'Ginger Root Extract 550mg', description: 'Organic ginger for nausea relief, digestion & anti-inflammatory support, 90 capsules', price: 9.99, image: 'assets/images/products/ginger-root.jpg', category: 'Anti-Inflammatory', inStock: true },
      { id: 210, name: 'Passionflower Calm Complex', description: 'Passionflower + lemon balm for daytime anxiety relief without drowsiness, 60 capsules', price: 13.99, image: 'assets/images/products/passionflower.jpg', category: 'Sleep', inStock: true },
      { id: 211, name: 'Milk Thistle 1000mg', description: 'Standardised silymarin extract for liver health & detox support, 120 capsules', price: 12.99, image: 'assets/images/products/milk-thistle.jpg', category: 'Detox', inStock: true },
      { id: 212, name: 'Green Tea Matcha Ceremonial Grade', description: 'Stone-ground Japanese matcha for antioxidants, focus & metabolism, 3oz tin', price: 24.99, image: 'assets/images/products/green-tea-matcha.jpg', category: 'Teas', inStock: false },
      { id: 213, name: 'Lions Mane Mushroom 500mg', description: 'Organic fruiting body extract for cognitive function & nerve growth, 90 capsules', price: 22.99, image: 'assets/images/products/lions-mane.jpg', category: 'Adaptogens', inStock: true },
    ],
  },
];
