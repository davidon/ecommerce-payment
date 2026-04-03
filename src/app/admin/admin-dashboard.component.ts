// Admin Portal — Dashboard Component
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { MerchantService } from '../services/merchant.service';
import { AuthService } from '../services/auth.service';
import { Merchant } from '../models/merchant.model';

@Component({
  selector: 'app-admin-dashboard',
  template: `
    <div class="admin-dashboard">
      <header class="admin-header">
        <h1>🔧 Admin Dashboard</h1>
        <div class="header-actions">
          <span class="user-badge">👤 {{ (authService.currentUser$ | async)?.username }}</span>
          <button class="btn-logout" (click)="logout()">Sign Out</button>
        </div>
      </header>

      <section class="merchants-section">
        <div class="section-header">
          <h2>Merchants ({{ (merchants$ | async)?.length }})</h2>
          <button class="btn-add" (click)="showAddForm = !showAddForm">
            {{ showAddForm ? '✕ Cancel' : '+ Add Merchant' }}
          </button>
        </div>

        <!-- Add Merchant Form -->
        <div class="add-form" *ngIf="showAddForm">
          <div class="form-row">
            <input [(ngModel)]="newMerchant.name" placeholder="Merchant Name" class="input">
            <input [(ngModel)]="newMerchant.slug" placeholder="url-slug" class="input">
            <input [(ngModel)]="newMerchant.logo" placeholder="Emoji 💊" class="input input-sm">
            <input [(ngModel)]="newMerchant.primaryColor" type="color" class="input input-sm">
            <button class="btn-save" (click)="addMerchant()" [disabled]="!newMerchant.name || !newMerchant.slug">
              Save
            </button>
          </div>
          <input [(ngModel)]="newMerchant.description" placeholder="Description" class="input input-full">
          <div class="form-row">
            <input [(ngModel)]="newMerchant.ownerUsername" placeholder="Owner Username (login as merchant)" class="input">
          </div>
        </div>

        <!-- Merchant List -->
        <div class="merchant-list">
          <div *ngFor="let merchant of merchants$ | async; trackBy: trackById"
               class="merchant-row" [class.inactive]="!merchant.active">
            <div class="merchant-info">
              <span class="merchant-logo" [style.background-color]="merchant.primaryColor + '20'">
                {{ merchant.logo }}
              </span>
              <div>
                <strong>{{ merchant.name }}</strong>
                <span class="slug">/m/{{ merchant.slug }}/</span>
                <span class="badge" [class.badge-active]="merchant.active"
                      [class.badge-inactive]="!merchant.active">
                  {{ merchant.active ? 'Active' : 'Inactive' }}
                </span>
              </div>
            </div>
            <div class="merchant-meta">
              <span>{{ merchant.products.length }} products</span>
              <span class="owner-tag">🏪 {{ merchant.ownerUsername }}</span>
            </div>
            <div class="merchant-actions">
              <button class="btn-sm" (click)="toggleActive(merchant.id)">
                {{ merchant.active ? 'Deactivate' : 'Activate' }}
              </button>
              <a class="btn-sm btn-manage" [routerLink]="['/admin/merchants', merchant.slug]">
                Manage Shop →
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .admin-dashboard { max-width: 960px; margin: 0 auto; padding: 24px; }
    .admin-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 32px; padding-bottom: 16px; border-bottom: 1px solid #e0e0e0;
    }
    .admin-header h1 { margin: 0; }
    .header-actions { display: flex; align-items: center; gap: 12px; }
    .user-badge { background: #f0f0f0; padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; }
    .btn-logout {
      background: none; border: 1px solid #ccc; padding: 6px 14px;
      border-radius: 6px; cursor: pointer; font-size: 0.85rem;
    }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .section-header h2 { margin: 0; }
    .btn-add {
      background: #2ecc71; color: #fff; border: none; padding: 8px 16px;
      border-radius: 6px; cursor: pointer; font-size: 0.9rem;
    }
    .add-form { background: #f9f9f9; padding: 16px; border-radius: 8px; margin-bottom: 16px; }
    .form-row { display: flex; gap: 8px; margin-bottom: 8px; }
    .input { padding: 8px; border: 1px solid #ccc; border-radius: 4px; font-size: 0.9rem; flex: 1; }
    .input-sm { max-width: 80px; flex: none; }
    .input-full { width: 100%; box-sizing: border-box; }
    .btn-save {
      background: #3498db; color: #fff; border: none; padding: 8px 16px;
      border-radius: 4px; cursor: pointer; flex: none;
    }
    .btn-save:disabled { opacity: 0.4; cursor: not-allowed; }
    .merchant-list { display: flex; flex-direction: column; gap: 12px; }
    .merchant-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px; border: 1px solid #e0e0e0; border-radius: 8px;
      transition: opacity 0.2s;
    }
    .merchant-row.inactive { opacity: 0.5; }
    .merchant-info { display: flex; align-items: center; gap: 12px; }
    .merchant-logo {
      font-size: 1.5rem; width: 44px; height: 44px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
    }
    .slug { color: #888; font-size: 0.8rem; margin-left: 6px; }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: 10px;
      font-size: 0.7rem; margin-left: 6px; font-weight: 600;
    }
    .badge-active { background: #d4edda; color: #155724; }
    .badge-inactive { background: #f8d7da; color: #721c24; }
    .merchant-meta { color: #888; font-size: 0.85rem; display: flex; flex-direction: column; gap: 2px; }
    .owner-tag { font-size: 0.75rem; }
    .merchant-actions { display: flex; gap: 8px; }
    .btn-sm {
      background: none; border: 1px solid #ccc; padding: 6px 12px;
      border-radius: 4px; cursor: pointer; font-size: 0.8rem; text-decoration: none; color: inherit;
    }
    .btn-manage { background: #eee; }
  `],
  standalone: false,
})
export class AdminDashboardComponent {
  merchants$: Observable<Merchant[]>;
  showAddForm = false;
  newMerchant = { name: '', slug: '', description: '', logo: '🏪', primaryColor: '#3498db', ownerUsername: '' };

  constructor(
    private merchantService: MerchantService,
    public authService: AuthService,
    private router: Router,
  ) {
    this.merchants$ = this.merchantService.merchants$;
  }

  trackById(_: number, merchant: Merchant): number {
    return merchant.id;
  }

  toggleActive(id: number): void {
    this.merchantService.toggleMerchantActive(id);
  }

  addMerchant(): void {
    if (!this.newMerchant.name || !this.newMerchant.slug) return;

    const merchant: Merchant = {
      id: this.merchantService.getNextId(),
      slug: this.newMerchant.slug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      name: this.newMerchant.name,
      description: this.newMerchant.description,
      logo: this.newMerchant.logo,
      primaryColor: this.newMerchant.primaryColor,
      active: true,
      ownerUsername: this.newMerchant.ownerUsername.toLowerCase() || this.newMerchant.slug.toLowerCase(),
      products: [],
    };

    this.merchantService.addMerchant(merchant);
    this.newMerchant = { name: '', slug: '', description: '', logo: '🏪', primaryColor: '#3498db', ownerUsername: '' };
    this.showAddForm = false;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }
}
