import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Order, OrderStatus } from './order.model';
import { OrderService } from './order.service';

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.css'
})
export class OrdersPageComponent implements OnInit {
  orders: Order[] = [];
  selectedOrder: Order | null = null;
  activeTab = 'Tất cả';
  keyword = '';
  statusFilter = '';
  fromDate = '';
  toDate = '';
  applied = false;
  selectedIds = new Set<number>();
  readonly tabs: { label: string; count: number }[] = [
    { label: 'Tất cả', count: 1292 }, { label: 'Chờ thanh toán', count: 0 },
    { label: 'Chờ giao hàng', count: 129 }, { label: 'Đang giao hàng', count: 21 },
    { label: 'Đã giao hàng', count: 147 }, { label: 'Trả hàng', count: 63 },
    { label: 'Đã hoàn thành', count: 41 }, { label: 'Đã huỷ', count: 891 }
  ];
  readonly statuses: OrderStatus[] = ['Chờ thanh toán', 'Chờ giao hàng', 'Đang giao hàng', 'Đã giao hàng', 'Trả hàng', 'Đã hoàn thành', 'Đã huỷ'];

  constructor(private readonly orderService: OrderService) {}

  ngOnInit(): void { this.orderService.getAll().subscribe(orders => this.orders = orders); }

  get filteredOrders(): Order[] {
    const query = this.keyword.trim().toLocaleLowerCase('vi');
    return this.orders.filter(order => {
      const date = order.createdAt.slice(0, 10);
      return (this.activeTab === 'Tất cả' || order.status === this.activeTab) &&
        (!this.statusFilter || order.status === this.statusFilter) &&
        (!query || order.customer.toLocaleLowerCase('vi').includes(query) || order.product.toLocaleLowerCase('vi').includes(query) || order.shippingCode.toLocaleLowerCase('vi').includes(query)) &&
        (!this.fromDate || date >= this.fromDate) && (!this.toDate || date <= this.toDate);
    });
  }

  setTab(label: string): void { this.activeTab = label; }
  showOrderDetails(order: Order): void {
    this.selectedOrder = order;
  }
  backToOrders(): void { this.selectedOrder = null; }
  get orderProgressIndex(): number {
    if (!this.selectedOrder) return -1;
    const progress: Partial<Record<OrderStatus, number>> = {
      'Chờ thanh toán': 0, 'Chờ giao hàng': 1, 'Chờ chuẩn bị hàng': 1,
      'Đang giao hàng': 2, 'Đã giao hàng': 3, 'Đã hoàn thành': 4
    };
    return progress[this.selectedOrder.status] ?? -1;
  }
  applyFilters(): void { this.applied = true; }
  resetFilters(): void { this.activeTab = 'Tất cả'; this.keyword = ''; this.statusFilter = ''; this.fromDate = ''; this.toDate = ''; this.applied = false; }
  toggleOne(id: number, checked: boolean): void { checked ? this.selectedIds.add(id) : this.selectedIds.delete(id); }
  get allSelected(): boolean { return this.filteredOrders.length > 0 && this.filteredOrders.every(order => this.selectedIds.has(order.id)); }
  toggleAll(checked: boolean): void { this.filteredOrders.forEach(order => this.toggleOne(order.id, checked)); }
  formatMoney(value: number): string { return `${value.toLocaleString('vi-VN')} đ`; }
  formatDate(value: string): string {
    const date = new Date(value);
    return `${date.toLocaleDateString('vi-VN')} ${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`;
  }
  exportCsv(): void {
    const rows = [['Khách hàng', 'Sản phẩm', 'Phân loại', 'Số lượng', 'Tổng tiền', 'Mã vận chuyển', 'Ngày tạo', 'Trạng thái'],
      ...this.filteredOrders.map(order => [order.customer, order.product, order.variant, String(order.quantity), String(order.total), order.shippingCode, this.formatDate(order.createdAt), order.status])];
    const csv = rows.map(row => row.map(value => `"${value.replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'danh-sach-don-hang.csv'; link.click(); URL.revokeObjectURL(url);
  }
}
