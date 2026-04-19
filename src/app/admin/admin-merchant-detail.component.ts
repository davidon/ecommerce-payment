// Admin Portal — Merchant Detail Component
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MerchantService } from '../services/merchant.service';
import { AuthService } from '../services/auth.service';
import { Merchant } from '../models/merchant.model';
import { Product } from '../models/product.model';

@Component({
  selector: 'app-admin-merchant-detail',
  template: `
    <div class="merchant-detail" *ngIf="merchant">
      <header class="detail-header">
        <a routerLink="/admin/dashboard" class="back-link">← Back to Dashboard</a>
        <h1>{{ merchant.logo }} {{ merchant.name }} — Shop Management</h1>
        <button class="btn-logout" (click)="logout()">Sign Out</button>
      </header>

      <!-- Merchant Info -->
      <section class="info-section">
        <h2>Merchant Info</h2>
        <div class="info-grid">
          <div><strong>Slug:</strong> /m/{{ merchant.slug }}/</div>
          <div><strong>Status:</strong>
            <span class="badge" [class.badge-active]="merchant.active"
                  [class.badge-inactive]="!merchant.active">
              {{ merchant.active ? 'Active' : 'Inactive' }}
            </span>
          </div>
          <div><strong>Color:</strong>
            <span class="color-swatch" [style.background-color]="merchant.primaryColor"></span>
            {{ merchant.primaryColor }}
          </div>
          <div><strong>Description:</strong> {{ merchant.description }}</div>
        </div>
      </section>

      <!-- Products Section -->
      <section class="products-section">
        <div class="section-header">
          <h2>Products ({{ merchant.products.length }})</h2>
          <button class="btn-add" (click)="showAddProduct = !showAddProduct">
            {{ showAddProduct ? '✕ Cancel' : '+ Add Product' }}
          </button>
        </div>

        <!-- Add Product Form -->
        <div class="add-form" *ngIf="showAddProduct">
          <form [formGroup]="productForm" (ngSubmit)="addProduct()">
            <div class="form-row">
              <input formControlName="name" placeholder="Product Name" class="input">
              <input formControlName="price" type="number" step="0.01" placeholder="Price" class="input input-price">
              <input formControlName="image" placeholder="Emoji" class="input input-sm">
              <input formControlName="category" placeholder="Category" class="input">
            </div>
            <div class="form-row">
              <input formControlName="description" placeholder="Description" class="input input-full">
              <button type="submit" class="btn-save" [disabled]="productForm.invalid">Add</button>
            </div>
          </form>
        </div>

        <!-- Product List -->
        <table class="product-table" *ngIf="merchant.products.length > 0">
          <thead>
            <tr>
              <th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>In Stock</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let product of merchant.products; trackBy: trackByProductId"
                [class.out-of-stock]="!product.inStock">
              <td><img [src]="product.image" [alt]="product.name" class="product-thumb" loading="lazy"></td>
              <td>{{ product.name }}</td>
              <td>{{ product.category }}</td>
              <td>{{ product.price | currency }}</td>
              <td>
                <span class="stock-badge" [class.in-stock]="product.inStock"
                      [class.no-stock]="!product.inStock">
                  {{ product.inStock ? 'Yes' : 'No' }}
                </span>
              </td>
              <td>
                <button class="btn-sm" (click)="toggleStock(product)">
                  {{ product.inStock ? 'Mark OOS' : 'Restock' }}
                </button>
                <button class="btn-sm btn-delete" (click)="removeProduct(product.id)">Remove</button>
              </td>
            </tr>
          </tbody>
        </table>
        <p class="empty-msg" *ngIf="merchant.products.length === 0">
          No products yet — add some above!
        </p>
      </section>

      <div class="shop-link">
        <a [routerLink]="['/m', merchant.slug, 'login']" target="_blank" class="btn-visit">
          🔗 Visit Shop as Customer
        </a>
      </div>
    </div>
  `,
  styles: [`
    .merchant-detail { max-width: 960px; margin: 0 auto; padding: 24px; }
    .detail-header {
      display: flex; align-items: center; gap: 16px;
      margin-bottom: 32px; padding-bottom: 16px; border-bottom: 1px solid #e0e0e0;
    }
    .detail-header h1 { margin: 0; flex: 1; font-size: 1.4rem; }
    .back-link { color: #888; text-decoration: none; font-size: 0.9rem; }
    .back-link:hover { color: #333; }
    .btn-logout {
      background: none; border: 1px solid #ccc; padding: 6px 14px;
      border-radius: 6px; cursor: pointer; font-size: 0.85rem;
    }
    .info-section, .products-section { margin-bottom: 32px; }
    .info-section h2, .products-section h2 { margin: 0 0 12px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 0.9rem; }
    .color-swatch {
      display: inline-block; width: 14px; height: 14px; border-radius: 3px;
      vertical-align: middle; margin-right: 4px;
    }
    .badge { padding: 2px 8px; border-radius: 10px; font-size: 0.7rem; font-weight: 600; }
    .badge-active { background: #d4edda; color: #155724; }
    .badge-inactive { background: #f8d7da; color: #721c24; }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .btn-add {
      background: #2ecc71; color: #fff; border: none; padding: 8px 16px;
      border-radius: 6px; cursor: pointer; font-size: 0.9rem;
    }
    .add-form { background: #f9f9f9; padding: 16px; border-radius: 8px; margin-bottom: 16px; }
    .form-row { display: flex; gap: 8px; margin-bottom: 8px; }
    .input { padding: 8px; border: 1px solid #ccc; border-radius: 4px; font-size: 0.9rem; flex: 1; }
    .input-sm { max-width: 80px; flex: none; }
    .input-price { max-width: 100px; }
    .input-full { flex: 3; }
    .btn-save {
      background: #3498db; color: #fff; border: none; padding: 8px 16px;
      border-radius: 4px; cursor: pointer; flex: none;
    }
    .btn-save:disabled { opacity: 0.4; cursor: not-allowed; }
    .product-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .product-table th { text-align: left; padding: 8px; border-bottom: 2px solid #e0e0e0; font-size: 0.8rem; color: #888; }
    .product-table td { padding: 8px; border-bottom: 1px solid #f0f0f0; }
    .product-table tr.out-of-stock { opacity: 0.5; }
    .stock-badge { padding: 2px 8px; border-radius: 10px; font-size: 0.7rem; font-weight: 600; }
    .in-stock { background: #d4edda; color: #155724; }
    .no-stock { background: #f8d7da; color: #721c24; }
    .btn-sm {
      background: none; border: 1px solid #ccc; padding: 4px 10px;
      border-radius: 4px; cursor: pointer; font-size: 0.75rem; margin-right: 4px;
    }
    .btn-delete { border-color: #e74c3c; color: #e74c3c; }
    .empty-msg { color: #888; text-align: center; padding: 20px; }
    .shop-link { text-align: center; margin-top: 24px; }
    .btn-visit {
      display: inline-block; padding: 10px 24px; background: #eee;
      border-radius: 6px; text-decoration: none; color: inherit; font-size: 0.9rem;
    }
    .btn-visit:hover { background: #ddd; }
    .product-thumb { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; }
  `],
  standalone: false,
})
export class AdminMerchantDetailComponent implements OnInit {
  merchant: Merchant | null = null;
  showAddProduct = false;
  productForm: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private merchantService: MerchantService,
    private authService: AuthService,
  ) {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      price: [0, [Validators.required, Validators.min(0.01)]],
      image: ['assets/images/products/vitamin-d3.jpg'],
      category: ['General', Validators.required],
    });
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      this.merchant = this.merchantService.getMerchantBySlug(slug)
        ?? this.merchantService.getAllMerchants().find(m => m.slug === slug) ?? null;
    }
    if (!this.merchant) {
      this.router.navigate(['/admin/dashboard']);
    }
  }

  trackByProductId(_: number, product: Product): number {
    return product.id;
  }

  addProduct(): void {
    if (!this.merchant || this.productForm.invalid) return;
    const val = this.productForm.value;
    const maxId = this.merchant.products.reduce((max, p) => Math.max(max, p.id), 0);
    const product: Product = {
      id: maxId + 1,
      name: val.name,
      description: val.description,
      price: +val.price,
      image: val.image,
      category: val.category,
      inStock: true,
    };
    this.merchant.products = [...this.merchant.products, product];
    this.merchantService.updateMerchant(this.merchant);
    this.productForm.reset({ image: 'assets/images/products/vitamin-d3.jpg', category: 'General', price: 0 });
    this.showAddProduct = false;
  }

  toggleStock(product: Product): void {
    if (!this.merchant) return;
    product.inStock = !product.inStock;
    this.merchantService.updateMerchant(this.merchant);
  }

  removeProduct(productId: number): void {
    if (!this.merchant) return;
    this.merchant.products = this.merchant.products.filter(p => p.id !== productId);
    this.merchantService.updateMerchant(this.merchant);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }
}
