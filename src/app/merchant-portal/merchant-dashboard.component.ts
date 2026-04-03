// Merchant Portal — Dashboard Component
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MerchantService } from '../services/merchant.service';
import { AuthService } from '../services/auth.service';
import { Merchant } from '../models/merchant.model';

@Component({
  selector: 'app-merchant-dashboard',
  template: `
    <div class="portal-page" *ngIf="merchant">
      <header class="portal-header">
        <div class="portal-brand" [style.color]="merchant.primaryColor">
          {{ merchant.logo }} {{ merchant.name }} — Merchant Portal
        </div>
        <div class="portal-actions">
          <span class="user-badge">🏪 {{ (authService.currentUser$ | async)?.username }}</span>
          <button class="btn-logout" (click)="logout()">Sign Out</button>
        </div>
      </header>

      <nav class="portal-nav">
        <a [routerLink]="['/m', merchant.slug, 'manage']" routerLinkActive="active"
           [routerLinkActiveOptions]="{ exact: true }">📊 Dashboard</a>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'products']" routerLinkActive="active">📦 Products</a>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'orders']" routerLinkActive="active">📋 Orders</a>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'settings']" routerLinkActive="active">⚙️ Settings</a>
        <span class="nav-separator">|</span>
        <a [routerLink]="['/m', merchant.slug, 'shop']" class="visit-shop">🛒 Visit Shop</a>
      </nav>

      <div class="dashboard-grid">
        <div class="stat-card">
          <div class="stat-value">{{ merchant.products.length }}</div>
          <div class="stat-label">Products</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ inStockCount }}</div>
          <div class="stat-label">In Stock</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" [class.inactive-text]="!merchant.active">
            {{ merchant.active ? 'Active' : 'Inactive' }}
          </div>
          <div class="stat-label">Status</div>
        </div>
      </div>

      <div class="quick-actions">
        <h3>Quick Actions</h3>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'products']" class="action-btn">
          📦 Manage Products
        </a>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'orders']" class="action-btn">
          📋 View Customer Orders
        </a>
        <a [routerLink]="['/m', merchant.slug, 'manage', 'settings']" class="action-btn">
          ⚙️ Edit Branding
        </a>
      </div>
    </div>
  `,
  styles: [`
    .portal-page { max-width: 960px; margin: 0 auto; padding: 24px; }
    .portal-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 8px; padding-bottom: 12px; border-bottom: 1px solid #e0e0e0;
    }
    .portal-brand { font-size: 1.4rem; font-weight: 700; }
    .portal-actions { display: flex; align-items: center; gap: 12px; }
    .user-badge { background: #f0f0f0; padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; }
    .btn-logout {
      background: none; border: 1px solid #ccc; padding: 6px 14px;
      border-radius: 6px; cursor: pointer; font-size: 0.85rem;
    }
    .portal-nav {
      display: flex; gap: 8px; margin-bottom: 32px; padding: 12px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .portal-nav a {
      padding: 8px 14px; border-radius: 6px; text-decoration: none;
      color: #555; font-size: 0.9rem; transition: background 0.15s;
    }
    .portal-nav a:hover { background: #f5f5f5; }
    .portal-nav a.active { background: #e8f5e9; color: #2e7d32; font-weight: 600; }
    .nav-separator { color: #ddd; align-self: center; }
    .visit-shop { color: #888 !important; font-style: italic; }
    .dashboard-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 32px;
    }
    .stat-card {
      background: #f9f9f9; border-radius: 12px; padding: 24px; text-align: center;
    }
    .stat-value { font-size: 2rem; font-weight: 700; margin-bottom: 4px; }
    .stat-label { color: #888; font-size: 0.85rem; }
    .inactive-text { color: #e74c3c; }
    .quick-actions { }
    .quick-actions h3 { margin: 0 0 16px; }
    .action-btn {
      display: inline-block; padding: 12px 20px; background: #f5f5f5;
      border-radius: 8px; text-decoration: none; color: inherit;
      margin-right: 12px; margin-bottom: 12px; font-size: 0.9rem;
      transition: background 0.15s;
    }
    .action-btn:hover { background: #e8e8e8; }
  `],
  standalone: false,
})
export class MerchantDashboardComponent {
  merchant!: Merchant;

  get inStockCount(): number {
    return this.merchant.products.filter(p => p.inStock).length;
  }

  constructor(
    private merchantService: MerchantService,
    public authService: AuthService,
    private router: Router,
  ) {
    this.merchant = this.merchantService.getActiveMerchant()!;
  }

  logout(): void {
    const slug = this.merchant.slug;
    this.authService.logout();
    this.router.navigate(['/m', slug, 'login']);
  }
}
