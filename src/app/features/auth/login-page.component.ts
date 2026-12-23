import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css'
})
export class LoginPageComponent {
  username = '';
  password = '';
  errorMessage = '';
  submitting = false;

  constructor(
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  submit(): void {
    this.errorMessage = '';
    const username = this.username.trim();
    if (!username || !this.password) {
      this.errorMessage = 'Vui lòng nhập tên đăng nhập và mật khẩu.';
      return;
    }

    this.submitting = true;
    this.authService.login({ username, password: this.password }).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
          ? returnUrl
          : '/products';
        void this.router.navigateByUrl(destination);
      },
      error: error => {
        console.error('Đăng nhập thất bại.', error);
        this.errorMessage = this.getErrorMessage(error);
        this.submitting = false;
      }
    });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const apiMessage = error.error?.message;
      if (typeof apiMessage === 'string' && apiMessage.trim()) return apiMessage;
      if (error.status === 0) return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
      if (error.status === 401 || error.status === 403) return 'Tên đăng nhập hoặc mật khẩu không chính xác.';
    }
    if (error instanceof Error && error.message) return error.message;
    return 'Đăng nhập không thành công. Vui lòng thử lại.';
  }
}
