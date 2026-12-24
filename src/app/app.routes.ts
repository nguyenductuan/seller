import { Routes } from '@angular/router';
import { CampaignsPageComponent } from './features/campaigns/campaigns-page.component';
import { OrdersPageComponent } from './features/orders/orders-page.component';
import { ProductsPageComponent } from './features/products/products-page.component';
import { WarehousesPageComponent } from './features/warehouses/warehouses-page.component';
import { PlaceholderPageComponent } from './features/shared/placeholder-page.component';
import { authGuard, guestGuard } from './core/auth.guard';
import { OverviewPageComponent } from './features/overview/overview-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  { path: 'login', loadComponent: () => import('./features/auth/login-page.component').then(module => module.LoginPageComponent), canActivate: [guestGuard], title: 'F2C Admin | Đăng nhập' },
  { path: 'overview', component: OverviewPageComponent, canActivate: [authGuard], title: 'F2C Admin | Tổng quan kinh doanh' },
  { path: 'products', component: ProductsPageComponent, canActivate: [authGuard], title: 'F2C Admin | Sản phẩm' },
  { path: 'orders', component: OrdersPageComponent, canActivate: [authGuard], title: 'F2C Admin | Đơn hàng' },
  { path: 'campaigns', component: CampaignsPageComponent, canActivate: [authGuard], title: 'F2C Admin | Chiến dịch' },
  { path: 'warehouses', component: WarehousesPageComponent, canActivate: [authGuard], title: 'F2C Admin | Địa chỉ kho' },
  { path: 'revenue', component: PlaceholderPageComponent, canActivate: [authGuard], title: 'F2C Admin | Doanh thu', data: { title: 'Quản lý Doanh Thu' } },
  { path: 'settings', component: PlaceholderPageComponent, canActivate: [authGuard], title: 'F2C Admin | Cài đặt', data: { title: 'Quản lý thông tin khác' } },
  { path: '**', redirectTo: 'products' }
];
