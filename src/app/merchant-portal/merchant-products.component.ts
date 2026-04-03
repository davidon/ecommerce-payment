import { Component } from '@angular/core';
import { MerchantService } from '../services/merchant.service';
import { Merchant } from '../models/merchant.model';
import { Product } from '../models/product.model';

@Component({
  selector: 'app-merchant-products',
  template: `
    <div class="portal-page" *ngIf="merchant">
      <h2>📦 Manage Products</h2>

      <div class="add-product-form">
        <h3>{{ editingProduct ? 'Edit Product' : 'Add Product' }}</h3>
        <div class="form-row">
          <input [(ngModel)]="form.name" placeholder="Product name" class="input" />
          <input [(ngModel)]="form.price" type="number" placeholder="Price" class="input input-sm" />
          <input [(ngModel)]="form.category" placeholder="Category" class="input" />
        </div>
        <div class="form-row">
          <input [(ngModel)]="form.description" placeholder="Description" class="input input-wide" />
          <label class="checkbox-label">
            <input type="checkbox" [(ngModel)]="form.inStock" /> In stock
          </label>
        </div>
        <div class="form-row">
          <button class="btn btn-primary" (click)="saveProduct()">
            {{ editingProduct ? '💾 Update' : '➕ Add Product' }}
          </button>
          <button class="btn btn-secondary" *ngIf="editingProduct" (click)="cancelEdit()">Cancel</button>
        </div>
      </div>

      <table class="product-table" *ngIf="merchant.products.length > 0">
        <thead>
          <tr>
            <th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let p of merchant.products; let i = index">
            <td>{{ p.name }}</td>
            <td>{{ p.category }}</td>
            <td>{{ p.price | currency }}</td>
            <td>
              <span class="badge" [class.badge-ok]="p.inStock" [class.badge-no]="!p.inStock">
                {{ p.inStock ? 'In Stock' : 'Out of Stock' }}
              </span>
            </td>
            <td class="action-cell">
              <button class="btn-sm" (click)="toggleStock(i)">{{ p.inStock ? '🚫' : '✅' }}</button>
              <button class="btn-sm" (click)="startEdit(i)">✏️</button>
              <button class="btn-sm btn-danger" (click)="removeProduct(i)">🗑️</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p *ngIf="merchant.products.length === 0" class="empty">No products yet. Add your first product above!</p>
    </div>
  `,
  styles: [`
    .portal-page { max-width: 960px; margin: 0 auto; padding: 24px; }
    h2 { margin: 0 0 24px; }
    .add-product-form {
      background: #f9f9f9; border-radius: 12px; padding: 20px; margin-bottom: 32px;
    }
    .add-product-form h3 { margin: 0 0 12px; }
    .form-row { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }
    .input {
      padding: 8px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 0.9rem;
    }
    .input-sm { width: 100px; }
    .input-wide { flex: 1; min-width: 200px; }
    .checkbox-label { display: flex; align-items: center; gap: 4px; font-size: 0.9rem; }
    .btn { padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; }
    .btn-primary { background: #4caf50; color: white; }
    .btn-secondary { background: #e0e0e0; }
    .product-table { width: 100%; border-collapse: collapse; }
    .product-table th {
      text-align: left; padding: 10px 12px; border-bottom: 2px solid #e0e0e0;
      font-size: 0.8rem; color: #888; text-transform: uppercase;
    }
    .product-table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
    .badge { padding: 3px 8px; border-radius: 4px; font-size: 0.8rem; }
    .badge-ok { background: #e8f5e9; color: #2e7d32; }
    .badge-no { background: #fce4ec; color: #c62828; }
    .action-cell { display: flex; gap: 6px; }
    .btn-sm {
      background: #f0f0f0; border: none; border-radius: 4px; padding: 4px 8px;
      cursor: pointer; font-size: 0.85rem;
    }
    .btn-danger { background: #fce4ec; }
    .empty { color: #888; font-style: italic; }
  `],
  standalone: false,
})
export class MerchantProductsComponent {
  merchant: Merchant | null = null;
  editingProduct: Product | null = null;
  editingIndex = -1;

  form: Partial<Product> & { inStock: boolean } = {
    name: '', price: 0, category: '', description: '', image: '📦', inStock: true,
  };

  constructor(private merchantService: MerchantService) {
    this.merchant = this.merchantService.getActiveMerchant();
  }

  saveProduct(): void {
    if (!this.merchant || !this.form.name) return;
    if (this.editingProduct && this.editingIndex >= 0) {
      const p = this.merchant.products[this.editingIndex];
      p.name = this.form.name!;
      p.price = this.form.price!;
      p.category = this.form.category ?? '';
      p.description = this.form.description ?? '';
      p.inStock = this.form.inStock;
      this.cancelEdit();
    } else {
      const newProduct: Product = {
        id: Date.now(),
        name: this.form.name!,
        price: this.form.price ?? 0,
        category: this.form.category ?? '',
        description: this.form.description ?? '',
        image: this.form.image ?? '📦',
        inStock: this.form.inStock,
      };
      this.merchant.products.push(newProduct);
      this.resetForm();
    }
  }

  startEdit(index: number): void {
    if (!this.merchant) return;
    const p = this.merchant.products[index];
    this.editingProduct = p;
    this.editingIndex = index;
    this.form = { name: p.name, price: p.price, category: p.category, description: p.description, inStock: p.inStock };
  }

  cancelEdit(): void {
    this.editingProduct = null;
    this.editingIndex = -1;
    this.resetForm();
  }

  toggleStock(index: number): void {
    if (!this.merchant) return;
    this.merchant.products[index].inStock = !this.merchant.products[index].inStock;
  }

  removeProduct(index: number): void {
    if (!this.merchant) return;
    this.merchant.products.splice(index, 1);
  }

  private resetForm(): void {
    this.form = { name: '', price: 0, category: '', description: '', image: '📦', inStock: true };
  }
}
