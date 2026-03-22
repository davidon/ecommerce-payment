/**
 * ═══════════════════════════════════════════════════════════════════
 * Auth Service — Authentication State Management
 * ═══════════════════════════════════════════════════════════════════
 *
 * Q115 (BehaviorSubject):  currentUser$ emits null or user object.
 *       New subscribers immediately get current auth state.
 * Q118 (shareReplay):  Not needed — BehaviorSubject already multicasts.
 * Q128 (providedIn: 'root'):  Singleton across the entire app.
 * Q148 (providedIn scopes):  'root' = one instance per application.
 * Q125 (CanActivate):  AuthGuard reads isLoggedIn() to protect routes.
 */

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
  avatar: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly isLoggedIn$ = this.currentUser$.pipe(map(user => !!user));

  /** Simulated login — in production this would call an HTTP endpoint */
  login(username: string, password: string): boolean {
    // Demo: accept any non-empty credentials
    if (!username || !password) return false;

    const user: User = {
      id: 1,
      username: username.toLowerCase(),
      email: `${username.toLowerCase()}@example.com`,
      fullName: username.charAt(0).toUpperCase() + username.slice(1) + ' Demo',
      role: username.toLowerCase() === 'admin' ? 'admin' : 'customer',
      avatar: '👤',
    };
    this.currentUserSubject.next(user);
    return true;
  }

  logout(): void {
    this.currentUserSubject.next(null);
  }

  isLoggedIn(): boolean {
    return this.currentUserSubject.getValue() !== null;
  }

  getUser(): User | null {
    return this.currentUserSubject.getValue();
  }
}
