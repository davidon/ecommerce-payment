/**
 * Merchant Portal Module — Lazy-loaded merchant owner management area.
 *
 * Routes (within /m/:merchantSlug/manage/...):
 *   /m/:merchantSlug/manage            → Merchant dashboard (overview)
 *   /m/:merchantSlug/manage/products   → Product management (CRUD)
 *   /m/:merchantSlug/manage/orders     → View customer orders
 *   /m/:merchantSlug/manage/settings   → Merchant branding settings
 */

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { MerchantDashboardComponent } from './merchant-dashboard.component';
import { MerchantProductsComponent } from './merchant-products.component';
import { MerchantOrdersComponent } from './merchant-orders.component';
import { MerchantSettingsComponent } from './merchant-settings.component';


const portalRoutes: Routes = [
  { path: '', component: MerchantDashboardComponent },
  { path: 'products', component: MerchantProductsComponent },
  { path: 'orders', component: MerchantOrdersComponent },
  { path: 'settings', component: MerchantSettingsComponent },
];

@NgModule({
  declarations: [
    MerchantDashboardComponent,
    MerchantProductsComponent,
    MerchantOrdersComponent,
    MerchantSettingsComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(portalRoutes),
  ],
})
export class MerchantPortalModule {}
