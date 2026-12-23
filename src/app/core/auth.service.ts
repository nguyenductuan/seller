import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, map, Observable, tap } from 'rxjs';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthUser {
  userId: number;
  username: string;
  role: string;
}

interface LoginResponse {
  message?: string;
  data?: {
    accessToken?: string;
    tokenType?: string;
    expiresIn?: number;
    userId?: number;
    username?: string;
    role?: string;
  };
}

const TOKEN_KEY = 'accessToken';
const TOKEN_EXPIRY_KEY = 'accessTokenExpiresAt';
const USER_KEY = 'authUser';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject: BehaviorSubject<AuthUser | null>;

  readonly user$: Observable<AuthUser | null>;

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router
  ) {
    this.userSubject = new BehaviorSubject<AuthUser | null>(this.readStoredUser());
    this.getAccessToken();
    this.user$ = this.userSubject.asObservable();
  }

  login(credentials: LoginCredentials): Observable<AuthUser> {
    return this.http.post<LoginResponse>('/v1/auth/login', credentials).pipe(
      map(response => {
        const data = response?.data;
        if (!data?.accessToken?.trim()) {
          throw new Error(response?.message || 'API đăng nhập không trả về access token hợp lệ.');
        }

        const user: AuthUser = {
          userId: Number(data.userId) || 0,
          username: data.username?.trim() || credentials.username,
          role: data.role?.trim() || ''
        };
        this.storeSession(data.accessToken.trim(), data.expiresIn, user);
        return user;
      }),
      tap(user => this.userSubject.next(user))
    );
  }

  getAccessToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY)?.trim();
    const expiresAt = Number(localStorage.getItem(TOKEN_EXPIRY_KEY));
    if (!token) return null;
    if (Number.isFinite(expiresAt) && expiresAt > 0 && Date.now() >= expiresAt) {
      this.clearSession();
      return null;
    }
    return token;
  }

  logout(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  private storeSession(token: string, expiresIn: number | undefined, user: AuthUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    if (Number.isFinite(expiresIn) && Number(expiresIn) > 0) {
      localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + Number(expiresIn) * 1000));
    } else {
      localStorage.removeItem(TOKEN_EXPIRY_KEY);
    }
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject?.next(null);
  }

  private readStoredUser(): AuthUser | null {
    const value = localStorage.getItem(USER_KEY);
    if (!value) return null;
    try {
      const user: unknown = JSON.parse(value);
      if (typeof user === 'object' && user !== null &&
        'username' in user && typeof user.username === 'string' &&
        'role' in user && typeof user.role === 'string' &&
        'userId' in user && typeof user.userId === 'number') {
        return user as AuthUser;
      }
    } catch (error) {
      console.error('Không thể đọc thông tin người dùng đã lưu.', error);
    }
    localStorage.removeItem(USER_KEY);
    return null;
  }
}
