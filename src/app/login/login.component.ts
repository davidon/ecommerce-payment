/**
 * ═══════════════════════════════════════════════════════════════════
 * Login Component — User authentication page
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q41  (Reactive Forms):     FormBuilder.group() with validators.
 * Q47  (dirty/touched):      Show errors only after interaction.
 * Q110 (Renderer2):          Could use Renderer2 for DOM access (SSR-safe).
 * Q125 (CanActivate guard):  After login, redirect to returnUrl or /shop.
 * Q142 (queryParams):        Reads returnUrl to redirect after login.
 * Q150 (inject()):           Demonstrates modern inject() function.
 */

import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: false,
})
export class LoginComponent {
  loginForm: FormGroup;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    // If already logged in, redirect away
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/shop']);
    }

    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(2)]],
      password: ['', [Validators.required, Validators.minLength(3)]],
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
      const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/shop';
      this.router.navigateByUrl(returnUrl);
    } else {
      this.errorMessage = 'Invalid username or password';
    }
  }

  hasError(control: string, error: string): boolean {
    const c = this.loginForm.get(control);
    return !!(c?.hasError(error) && c?.touched);
  }
}
