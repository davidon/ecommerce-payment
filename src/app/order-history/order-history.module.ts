/**
 * ═══════════════════════════════════════════════════════════════════
 * Order History Module — Lazy-loaded feature module
 * ═══════════════════════════════════════════════════════════════════
 *
 * ─── Q64 / Q86: Lazy Loading ───
 * CONCEPT:
 *   Lazy loading splits the application into multiple bundles (chunks).
 *   This module is NOT imported in AppModule — instead, the router loads
 *   it ON DEMAND when the user navigates to /orders.
 *
 *   loadChildren: () => import('./order-history/order-history.module')
 *     .then(m => m.OrderHistoryModule)
 *
 *   Benefits:
 *     - Smaller initial bundle → faster first paint
 *     - User only downloads code for features they actually visit
 *     - Module boundary provides clear architectural separation
 *
 * ─── Q99: RouterModule.forChild ───
 * CONCEPT:
 *   Feature modules use RouterModule.forChild(routes) — NOT forRoot().
 *   forRoot() registers the Router singleton + routes (only in AppModule).
 *   forChild() adds routes WITHOUT re-registering the Router singleton.
 *   Using forRoot() in a feature module would create a duplicate Router
 *   instance causing unpredictable navigation.
 *
 * ─── Q94: NgModule in Feature Modules ───
 *   declarations: Components OWNED by this feature (OrderHistoryComponent)
 *   imports:      SharedModule for pipes/directives + RouterModule for routes
 *   No bootstrap:  Only the root module uses bootstrap
 *   No exports:    Components are accessed via routing, not direct usage
 * ═══════════════════════════════════════════════════════════════════
 */

import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { OrderHistoryComponent } from './order-history.component';

/**
 * Q99 (forChild): Routes for this lazy-loaded module.
 * The empty path '' matches the parent route's path (/orders).
 * When the router lazy-loads this module, it resolves '' to the
 * OrderHistoryComponent — so /orders renders OrderHistoryComponent.
 */
const routes: Routes = [
  { path: '', component: OrderHistoryComponent },
];

@NgModule({
  declarations: [OrderHistoryComponent],  // Q94: This module OWNS OrderHistoryComponent
  imports: [
    SharedModule,                          // Q95: Shared pipes, directives, components
    RouterModule.forChild(routes),         // Q99: Feature routes — NOT forRoot!
  ],
})
export class OrderHistoryModule {}
