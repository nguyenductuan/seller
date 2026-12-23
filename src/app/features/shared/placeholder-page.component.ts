import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  standalone: true,
  template: '<section class="products-card landing-card"><span class="landing-icon">▦</span><p class="eyebrow">F2C ADMIN</p><h1>{{ title }}</h1><p class="page-subtitle">Màn hình này sẽ được triển khai ở feature riêng.</p></section>'
})
export class PlaceholderPageComponent {
  @Input() title = 'Khu vực quản lý';
}
