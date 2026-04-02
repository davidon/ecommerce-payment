/**
 * Admin Module — Lazy-loaded admin section for merchant management.
 *
 * Routes:
 *   /admin/login     — Admin authentication
 *   /admin/dashboard — List all merchants, add/toggle active
 *   /admin/merchants/:slug — Manage a specific merchant's shop
 */

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { AdminLoginComponent } from './admin-login.component';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { AdminMerchantDetailComponent } from './admin-merchant-detail.component';
import { AdminGuard } from './admin.guard';

const adminRoutes: Routes = [
  { path: 'login', component: AdminLoginComponent },
  {
    path: 'dashboard',
    component: AdminDashboardComponent,
    canActivate: [AdminGuard],
  },
  {
    path: 'merchants/:slug',
    component: AdminMerchantDetailComponent,
    canActivate: [AdminGuard],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
];

@NgModule({
  declarations: [
    AdminLoginComponent,
    AdminDashboardComponent,
    AdminMerchantDetailComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(adminRoutes),
  ],
})
export class AdminModule {}
