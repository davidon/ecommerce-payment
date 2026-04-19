/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Product & Cart Item Models
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Feature:
 *   Defines the data structures for the shopping cart feature — products
 *   that can be purchased and cart items (product + quantity).
 *
 * Angular Concepts Demonstrated:
 *   - Q34 (InjectionToken):  ORDER_CONFIG token provides app-wide order
 *     settings (tax rate, free-shipping threshold) via DI instead of
 *     hard-coded constants. Any component/service can inject it.
 *   - Q35 (Provider types):  The token is registered with `useValue` in
 *     AppModule's providers array, making the config object injectable.
 *   - Q78 (Typed interfaces): Strong typing for API-like data structures
 *     ensures compile-time safety across the entire cart flow.
 *
 * Architecture:
 *   These interfaces are consumed by CartService (BehaviorSubject state),
 *   ShoppingCartComponent (display + quantity editing), and
 *   PaymentStateService (order total forwarded to payment form).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { InjectionToken } from '@angular/core';

/**
 * Represents a purchasable product in the catalogue.
 * Used by ShoppingCartComponent to display product details.
 */
export interface Product {
  id: number;             // Unique identifier — used as trackBy key (Q85)
  name: string;           // Display name
  description: string;    // Short product description
  price: number;          // Unit price in dollars
  image: string;          // Asset path for product image (e.g. 'assets/images/products/vitamin-d3.jpg')
  category: string;       // Product category for potential filtering
  inStock: boolean;       // Availability flag
  merchantSlug?: string;  // Internal: which merchant owns this product (hidden from customers)
}

/**
 * A cart item combines a Product reference with a user-selected quantity.
 * Stored in CartService's BehaviorSubject (Q51) for reactive state management.
 */
export interface CartItem {
  product: Product;       // Reference to the full product
  quantity: number;       // User-selected quantity (1+)
}

/**
 * App-wide order configuration — injected via InjectionToken (Q34).
 * Demonstrates how to use DI for configuration instead of hard-coded values.
 * In production, these values might come from an environment file (Q96)
 * or a remote config API.
 */
export interface OrderConfig {
  taxRate: number;              // Tax percentage (e.g. 0.08 = 8%)
  freeShippingThreshold: number; // Order subtotal above which shipping is free
  shippingCost: number;         // Flat shipping cost when below threshold
  currency: string;             // Currency symbol for display
}

/**
 * InjectionToken for OrderConfig — Q34 (InjectionToken).
 *
 * Why InjectionToken instead of a class?
 *   TypeScript interfaces are erased at runtime, so Angular's DI system
 *   cannot use an interface as a token. InjectionToken creates a unique
 *   runtime token that can be used with @Inject() decorator.
 *
 * Usage in a component or service:
 *   constructor(@Inject(ORDER_CONFIG) private config: OrderConfig) {}
 *
 * Provider registration (in AppModule):
 *   { provide: ORDER_CONFIG, useValue: { taxRate: 0.08, ... } }
 */
export const ORDER_CONFIG = new InjectionToken<OrderConfig>('OrderConfig');

/**
 * Default order configuration values.
 * Registered in AppModule via `useValue` provider (Q35).
 */
export const DEFAULT_ORDER_CONFIG: OrderConfig = {
  taxRate: 0.08,                // 8% sales tax
  freeShippingThreshold: 50,    // Free shipping on orders $50+ (cheap vitamins = lower threshold)
  shippingCost: 5.99,           // Flat $5.99 shipping otherwise
  currency: '$',                // US Dollar
};

/**
 * Sample product catalogue — pre-loaded into the shopping cart.
 * In production, this would come from an HTTP GET request (Q71).
 *
 * Each product has a unique id used as the trackBy key (Q85) in *ngFor
 * to optimize DOM updates when the list changes.
 */
export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'Vitamin D3 5000 IU',
    description: 'High-potency sunshine vitamin for immune support & bone health, 360 softgels',
    price: 9.99,
    image: '☀️',
    category: 'Vitamins',
    inStock: true,
  },
  {
    id: 2,
    name: 'Omega-3 Fish Oil 1000mg',
    description: 'Triple-strength EPA/DHA for heart & brain health, 120 softgels',
    price: 14.99,
    image: '🐟',
    category: 'Supplements',
    inStock: true,
  },
  {
    id: 3,
    name: 'Daily Multivitamin',
    description: 'Complete A-Z multivitamin with iron, zinc & B-complex, 365 tablets',
    price: 12.49,
    image: '💊',
    category: 'Vitamins',
    inStock: true,
  },
  {
    id: 4,
    name: 'Probiotic 50 Billion CFU',
    description: '16-strain shelf-stable probiotic for digestive & gut health, 60 capsules',
    price: 19.99,
    image: '🦠',
    category: 'Supplements',
    inStock: true,
  },
  {
    id: 5,
    name: 'Zinc 50mg + Vitamin C',
    description: 'Immune defense combo — chelated zinc with 1000mg Vitamin C, 120 capsules',
    price: 7.99,
    image: '🛡️',
    category: 'OTC Health',
    inStock: true,
  },
  {
    id: 6,
    name: 'Magnesium Glycinate 400mg',
    description: 'Highly absorbable magnesium for sleep, muscle recovery & relaxation, 180 capsules',
    price: 16.99,
    image: '🌙',
    category: 'Supplements',
    inStock: false,   // Out of stock — demonstrates conditional rendering (Q7)
  },
];
