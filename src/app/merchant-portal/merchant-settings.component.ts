// Merchant Portal — Settings Component
import { Component } from '@angular/core';
import { MerchantService } from '../services/merchant.service';
import { Merchant } from '../models/merchant.model';

@Component({
  selector: 'app-merchant-settings',
  template: `
    <div class="portal-page" *ngIf="merchant">
      <h2>⚙️ Merchant Settings</h2>

      <div class="settings-form">
        <div class="form-group">
          <label>Merchant Name</label>
          <input [(ngModel)]="merchant.name" class="input" />
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea [(ngModel)]="merchant.description" class="input textarea" rows="3"></textarea>
        </div>
        <div class="form-group">
          <label>Logo (emoji)</label>
          <input [(ngModel)]="merchant.logo" class="input input-sm" />
        </div>
        <div class="form-group">
          <label>Primary Color</label>
          <div class="color-row">
            <input type="color" [(ngModel)]="merchant.primaryColor" class="color-picker" />
            <span class="color-value">{{ merchant.primaryColor }}</span>
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" [(ngModel)]="merchant.active" />
            Shop Active (visible to customers)
          </label>
        </div>

        <div class="actions">
          <button class="btn btn-primary" (click)="save()">💾 Save Settings</button>
          <span class="saved-msg" *ngIf="saved">✅ Saved!</span>
        </div>
      </div>

      <div class="danger-zone">
        <h3>Danger Zone</h3>
        <p class="warning">These actions are irreversible in a real application.</p>
        <button class="btn btn-danger" disabled>🗑️ Request Account Deletion</button>
      </div>
    </div>
  `,
  styles: [`
    .portal-page { max-width: 640px; margin: 0 auto; padding: 24px; }
    h2 { margin: 0 0 24px; }
    .settings-form {
      background: #f9f9f9; border-radius: 12px; padding: 24px; margin-bottom: 32px;
    }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 0.9rem; }
    .input {
      width: 100%; padding: 8px 12px; border: 1px solid #ddd;
      border-radius: 6px; font-size: 0.9rem; box-sizing: border-box;
    }
    .input-sm { width: 120px; }
    .textarea { resize: vertical; font-family: inherit; }
    .color-row { display: flex; align-items: center; gap: 8px; }
    .color-picker { width: 48px; height: 36px; border: 1px solid #ddd; border-radius: 6px; cursor: pointer; }
    .color-value { font-family: monospace; font-size: 0.85rem; color: #888; }
    .checkbox-label { display: flex; align-items: center; gap: 6px; font-weight: normal !important; }
    .actions { display: flex; align-items: center; gap: 12px; margin-top: 20px; }
    .btn { padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; }
    .btn-primary { background: #4caf50; color: white; }
    .btn-danger { background: #ef5350; color: white; }
    .saved-msg { color: #2e7d32; font-size: 0.9rem; }
    .danger-zone {
      border: 1px solid #ef5350; border-radius: 12px; padding: 20px;
    }
    .danger-zone h3 { color: #c62828; margin: 0 0 8px; }
    .warning { color: #888; font-size: 0.85rem; margin-bottom: 12px; }
  `],
  standalone: false,
})
export class MerchantSettingsComponent {
  merchant!: Merchant;
  saved = false;

  constructor(private merchantService: MerchantService) {
    this.merchant = this.merchantService.getActiveMerchant()!;
  }

  save(): void {
    this.saved = true;
    setTimeout(() => this.saved = false, 2000);
  }
}
