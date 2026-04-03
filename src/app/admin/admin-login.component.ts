// Admin Portal — Login Component
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-admin-login',
  template: `
    <div class="admin-login-card">
      <div class="login-icon">🔧</div>
      <h2>Admin Portal</h2>
      <p class="subtitle">Sign in with admin credentials</p>

      <form [formGroup]="loginForm" (ngSubmit)="onLogin()">
        <div class="form-group">
          <label for="admin-username">Username</label>
          <input id="admin-username" formControlName="username" type="text"
                 placeholder="admin" autocomplete="username">
        </div>
        <div class="form-group">
          <label for="admin-password">Password</label>
          <input id="admin-password" formControlName="password" type="password"
                 placeholder="Password" autocomplete="current-password">
        </div>
        <div class="error-banner" *ngIf="errorMessage">{{ errorMessage }}</div>
        <button type="submit" class="login-btn" [disabled]="loginForm.invalid">
          Sign In →
        </button>
      </form>

      <div class="demo-hint">
        <p>💡 Use <strong>admin</strong> / <strong>Admin1234!</strong> for admin access</p>
      </div>

      <a routerLink="/" class="back-link">← Back to Merchants</a>
    </div>
  `,
  styles: [`
    .admin-login-card {
      max-width: 400px; margin: 60px auto; padding: 32px;
      border: 1px solid #ddd; border-radius: 12px; text-align: center;
    }
    .login-icon { font-size: 2.5rem; margin-bottom: 8px; }
    h2 { margin: 0 0 4px; }
    .subtitle { color: #888; margin-bottom: 20px; }
    .form-group { margin-bottom: 16px; text-align: left; }
    .form-group label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 0.9rem; }
    .form-group input {
      width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 6px; font-size: 1rem;
      box-sizing: border-box;
    }
    .error-banner { background: #ffe0e0; color: #c00; padding: 8px; border-radius: 6px; margin-bottom: 12px; }
    .login-btn {
      width: 100%; padding: 12px; background: #2c3e50; color: #fff;
      border: none; border-radius: 6px; font-size: 1rem; cursor: pointer;
    }
    .login-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .demo-hint { margin-top: 16px; font-size: 0.85rem; color: #888; }
    .back-link { display: inline-block; margin-top: 16px; color: #888; font-size: 0.85rem; text-decoration: none; }
    .back-link:hover { color: #333; }
  `],
  standalone: false,
})
export class AdminLoginComponent {
  loginForm: FormGroup;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    // If already logged in as admin, go to dashboard
    const user = this.authService.getUser();
    if (user?.role === 'admin') {
      this.router.navigate(['/admin/dashboard']);
    }

    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { username, password } = this.loginForm.value;
    const success = this.authService.login(username, password);

    if (success) {
      const user = this.authService.getUser();
      if (user?.role === 'admin') {
        this.router.navigate(['/admin/dashboard']);
      } else {
        this.authService.logout();
        this.errorMessage = 'Access denied — admin role required';
      }
    } else {
      this.errorMessage = 'Invalid credentials';
    }
  }
}
