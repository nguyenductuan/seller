import { Component, DestroyRef, ViewEncapsulation, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  encapsulation: ViewEncapsulation.None
})
export class AppComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);
  isLoginRoute = false;
  isOverviewRoute = false;
  overviewMenuCollapsed = false;

  readonly navItems = [
    { icon: '▦', label: 'Tổng quan kinh doanh', route: '/overview' },
    { icon: '▣', label: 'Quản lý Sản Phẩm', route: '/products' },
    { icon: '▤', label: 'Quản lý Doanh Thu', route: '/revenue' },
    { icon: '⚑', label: 'Quản lý Chiến Dịch', route: '/campaigns' },
    { icon: '▧', label: 'Quản lý Đơn Hàng', route: '/orders' },
    { icon: '⌖', label: 'Quản lý địa chỉ kho', route: '/warehouses' },
    { icon: '♙', label: 'Quản lý thông tin khác', route: '/settings' }
  ];

  constructor(router: Router) {
    this.isLoginRoute = router.url.startsWith('/login');
    this.isOverviewRoute = router.url.startsWith('/overview');
    router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(event => {
      this.isLoginRoute = event.urlAfterRedirects.startsWith('/login');
      this.isOverviewRoute = event.urlAfterRedirects.startsWith('/overview');
      this.overviewMenuCollapsed = false;
    });
  }

  toggleOverviewMenu(): void {
    if (this.isOverviewRoute) this.overviewMenuCollapsed = !this.overviewMenuCollapsed;
  }
}
