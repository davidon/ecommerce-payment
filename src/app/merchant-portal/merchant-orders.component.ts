import { Component } from '@angular/core';
import { MerchantService } from '../services/merchant.service';
import { Merchant } from '../models/merchant.model';

interface MockOrder {
  id: number;
  customer: string;
  items: string;
  total: number;
  status: 'pending' | 'shipped' | 'delivered';
  date: string;
}

@Component({
  selector: 'app-merchant-orders',
  template: `
    <div class="portal-page" *ngIf="merchant">
      <h2>📋 Customer Orders</h2>

      <div class="order-stats">
        <div class="stat">{{ orders.length }} Total</div>
        <div class="stat">{{ pendingCount }} Pending</div>
        <div class="stat">{{ shippedCount }} Shipped</div>
        <div class="stat">{{ deliveredCount }} Delivered</div>
      </div>

      <table class="orders-table" *ngIf="orders.length > 0">
        <thead>
          <tr>
            <th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let o of orders">
            <td>#{{ o.id }}</td>
            <td>{{ o.customer }}</td>
            <td>{{ o.items }}</td>
            <td>{{ o.total | currency }}</td>
            <td>
              <span class="badge" [ngClass]="'badge-' + o.status">{{ o.status }}</span>
            </td>
            <td>{{ o.date }}</td>
            <td>
              <select [ngModel]="o.status" (ngModelChange)="updateStatus(o, $event)">
                <option value="pending">Pending</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
      <p *ngIf="orders.length === 0" class="empty">No orders yet!</p>
    </div>
  `,
  styles: [`
    .portal-page { max-width: 960px; margin: 0 auto; padding: 24px; }
    h2 { margin: 0 0 24px; }
    .order-stats {
      display: flex; gap: 16px; margin-bottom: 24px;
    }
    .stat {
      background: #f5f5f5; border-radius: 8px; padding: 10px 18px;
      font-size: 0.9rem; font-weight: 600;
    }
    .orders-table { width: 100%; border-collapse: collapse; }
    .orders-table th {
      text-align: left; padding: 10px 12px; border-bottom: 2px solid #e0e0e0;
      font-size: 0.8rem; color: #888; text-transform: uppercase;
    }
    .orders-table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
    .badge { padding: 3px 8px; border-radius: 4px; font-size: 0.8rem; }
    .badge-pending { background: #fff3e0; color: #e65100; }
    .badge-shipped { background: #e3f2fd; color: #1565c0; }
    .badge-delivered { background: #e8f5e9; color: #2e7d32; }
    select {
      padding: 4px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 0.85rem;
    }
    .empty { color: #888; font-style: italic; }
  `],
  standalone: false,
})
export class MerchantOrdersComponent {
  merchant: Merchant | null = null;
  orders: MockOrder[] = [];

  get pendingCount(): number { return this.orders.filter(o => o.status === 'pending').length; }
  get shippedCount(): number { return this.orders.filter(o => o.status === 'shipped').length; }
  get deliveredCount(): number { return this.orders.filter(o => o.status === 'delivered').length; }

  constructor(private merchantService: MerchantService) {
    this.merchant = this.merchantService.getActiveMerchant();
    if (this.merchant) {
      this.orders = this.generateMockOrders(this.merchant.slug);
    }
  }

  updateStatus(order: MockOrder, newStatus: 'pending' | 'shipped' | 'delivered'): void {
    order.status = newStatus;
  }

  private generateMockOrders(slug: string): MockOrder[] {
    return [
      { id: 1001, customer: 'Alice Johnson', items: '2 products', total: 45.99, status: 'delivered', date: '2025-01-10' },
      { id: 1002, customer: 'Bob Smith', items: '1 product', total: 22.50, status: 'shipped', date: '2025-01-12' },
      { id: 1003, customer: 'Carol White', items: '3 products', total: 78.00, status: 'pending', date: '2025-01-14' },
    ];
  }
}
