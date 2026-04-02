/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Merchant Service — Multi-Tenant State Management
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Central service for multi-merchant (multi-tenant) support.
 * Resolves merchant slugs from the URL, holds the active merchant,
 * and provides merchant-scoped data (products, branding).
 *
 * Architecture:
 *   URL /m/:merchantSlug/shop → MerchantResolver sets active merchant
 *   → MerchantService.activeMerchant$ emits → components react
 *   → CartService/AuthService scope data per merchant
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Merchant, SAMPLE_MERCHANTS } from '../models/merchant.model';

@Injectable({ providedIn: 'root' })
export class MerchantService {

  /** All registered merchants — in production from an API */
  private merchantsSubject = new BehaviorSubject<Merchant[]>(SAMPLE_MERCHANTS);
  readonly merchants$: Observable<Merchant[]> = this.merchantsSubject.asObservable();

  /** The currently active merchant (set by route resolver) */
  private activeMerchantSubject = new BehaviorSubject<Merchant | null>(null);
  readonly activeMerchant$: Observable<Merchant | null> = this.activeMerchantSubject.asObservable();

  /**
   * Look up a merchant by slug.
   * Returns null if not found or inactive.
   */
  getMerchantBySlug(slug: string): Merchant | null {
    const merchants = this.merchantsSubject.getValue();
    return merchants.find(m => m.slug === slug && m.active) ?? null;
  }

  /** Get all merchants (for admin listing) */
  getAllMerchants(): Merchant[] {
    return this.merchantsSubject.getValue();
  }

  /** Set the active merchant — called by route resolver */
  setActiveMerchant(merchant: Merchant | null): void {
    this.activeMerchantSubject.next(merchant);
  }

  /** Get the current active merchant synchronously */
  getActiveMerchant(): Merchant | null {
    return this.activeMerchantSubject.getValue();
  }

  /** Get the active merchant's slug for building routes */
  getActiveSlug(): string {
    return this.activeMerchantSubject.getValue()?.slug ?? '';
  }

  // ─── Admin Merchant Management Methods ─────────────────────

  /** Add a new merchant */
  addMerchant(merchant: Merchant): void {
    const current = this.merchantsSubject.getValue();
    this.merchantsSubject.next([...current, merchant]);
  }

  /** Update an existing merchant */
  updateMerchant(updated: Merchant): void {
    const current = this.merchantsSubject.getValue();
    this.merchantsSubject.next(
      current.map(m => m.id === updated.id ? updated : m)
    );
  }

  /** Toggle merchant active status */
  toggleMerchantActive(merchantId: number): void {
    const current = this.merchantsSubject.getValue();
    this.merchantsSubject.next(
      current.map(m => m.id === merchantId ? { ...m, active: !m.active } : m)
    );
  }

  /** Get next available merchant ID */
  getNextId(): number {
    const current = this.merchantsSubject.getValue();
    return Math.max(...current.map(m => m.id), 0) + 1;
  }
}
