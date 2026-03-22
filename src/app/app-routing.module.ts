/**
 * ═══════════════════════════════════════════════════════════════════
 * App Routing Module — All application routes
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q141 (lazy loading):  Order history & invoice could be lazy-loaded
 *       modules in a large app. Here we use eager loading for simplicity
 *       but demonstrate the route guard and URL parameter patterns.
 * Q125 (CanActivate):  AuthGuard protects /shop, /orders, /invoice.
 * Q126 (CanDeactivate): UnsavedChangesGuard on checkout.
 * Q142 (route params):  /invoice/:orderId reads the order ID.
 * Q143 (route animations): data.animation triggers page transitions.
 */

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './login/login.component';
import { ShopComponent } from './shop/shop.component';
import { ProductReviewsComponent } from './reviews/product-reviews.component';
import { OrderHistoryComponent } from './order-history/order-history.component';
import { InvoiceComponent } from './invoice/invoice.component';
import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    data: { animation: 'login' },
  },
  {
    path: 'shop',
    component: ShopComponent,
    canActivate: [AuthGuard],
    data: { animation: 'shop' },
  },
  {
    path: 'reviews',
    component: ProductReviewsComponent,
    canActivate: [AuthGuard],
    data: { animation: 'reviews' },
  },
  {
    path: 'orders',
    component: OrderHistoryComponent,
    canActivate: [AuthGuard],
    data: { animation: 'orders' },
  },
  {
    path: 'invoice/:orderId',
    component: InvoiceComponent,
    canActivate: [AuthGuard],
    data: { animation: 'invoice' },
  },
  // Default redirect
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
