// Admin Portal — Admin Guard
import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Admin Guard — only allows users with role 'admin' to access admin routes.
 */
@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  canActivate(): boolean | UrlTree {
    const user = this.authService.getUser();
    if (user?.role === 'admin') {
      return true;
    }
    return this.router.createUrlTree(['/admin/login']);
  }
}
