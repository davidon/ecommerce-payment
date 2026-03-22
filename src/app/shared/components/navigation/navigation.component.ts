/**
 * ═══════════════════════════════════════════════════════════════════
 * Navigation Component — App-wide header with nav links
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q107 (*appUnless):   Shows login link when NOT logged in.
 * Q142 (routerLink):   Angular Router navigation directives.
 * Q143 (routerLinkActive): Highlights the active nav link.
 * Q137 (OnPush):       Performance-optimized change detection.
 */

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { CartService } from '../../../services/cart.service';

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  styleUrls: ['./navigation.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
  constructor(
    public authService: AuthService,
    public cartService: CartService,
    private router: Router,
  ) {}

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
