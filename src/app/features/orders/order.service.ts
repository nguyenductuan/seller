import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Order } from './order.model';

const SAMPLE_ORDERS: Order[] = [
  { id: 1, customer: 'Hasakidsdsdsd', product: 'Quần áo mùa đông', variant: 'M | Lam', image: '🧥', quantity: 1, total: 90000, shippingCode: '303316515069', createdAt: '2026-10-16T13:20', status: 'Trả hàng', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: 'Giao hàng thất bại - tiêu hủy', refundStatus: '—', disputeCount: 0 },
  { id: 2, customer: 'Hasakidsdsdsd', product: 'Quần áo mùa đông', variant: 'Lam | M', image: '🧥', quantity: 1, total: 90000, shippingCode: '-', createdAt: '2026-10-16T10:28', status: 'Đã hoàn thành', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: '--', refundStatus: '---', disputeCount: 0, shippingRecipient: 'Nguyễn Văn Anh', shippingPhone: '********52', shippingAddress: 'Số 127, Chung Cư F4, Phường Yên Hòa, TP.Hà Nội', carrier: 'Viettel Post', pickupLocation: 'Lấy hàng tại kho', sellerDiscount: 0, sellerShippingFee: 0, serviceFee: 0, buyerShippingFee: 0, buyerVoucher: 0 },
  { id: 3, customer: 'Hasakidsdsdsd', product: 'Quần áo mùa đông', variant: 'M | Lam', image: '🧥', quantity: 1, total: 90000, shippingCode: '-', createdAt: '2026-10-15T16:08', status: 'Đã huỷ', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: '--', refundStatus: '---', disputeCount: 0 },
  { id: 4, customer: 'Hasakidsdsdsd', product: 'Quần áo mùa đông', variant: 'M | Lam', image: '🧥', quantity: 1, total: 90000, shippingCode: '-', createdAt: '2026-10-15T14:09', status: 'Trả hàng', note: '-', requestCode: '1560188228498178048', reason: 'Thiếu hàng', requestedAt: '14:11 15/10/2026', orderStatus: 'Chờ giao hàng', refundStatus: '---', disputeCount: 1 },
  { id: 5, customer: 'Hasakidsdsdsd', product: 'Quần áo mùa đông', variant: 'M | Lam', image: '🧥', quantity: 1, total: 90000, shippingCode: '-', createdAt: '2026-10-15T14:03', status: 'Trả hàng', note: '-', requestCode: '1560186778137214976', reason: 'Thiếu hàng', requestedAt: '14:05 15/10/2026', orderStatus: 'Chờ giao hàng', refundStatus: '---', disputeCount: 1 },
  { id: 6, customer: 'F2C Customer', product: 'Tai nghe bluetooth không dây', variant: 'Đen', image: '🎧', quantity: 1, total: 189000, shippingCode: '-', createdAt: '2026-10-14T14:20', status: 'Chờ giao hàng', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: 'Chờ giao hàng', refundStatus: '---', disputeCount: 0 },
  { id: 7, customer: 'Nguyen Minh', product: 'Áo khoác gió unisex', variant: 'M | Đen', image: '🧥', quantity: 2, total: 398000, shippingCode: 'VPF2C1542953266', createdAt: '2026-10-13T09:12', status: 'Đang giao hàng', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: 'Đang giao hàng', refundStatus: '---', disputeCount: 0 },
  { id: 8, customer: 'Tran Ha', product: 'Bộ sản phẩm chăm sóc nhà cửa', variant: 'Tiêu chuẩn', image: '🧴', quantity: 1, total: 320000, shippingCode: '-', createdAt: '2026-10-12T11:30', status: 'Đã giao hàng', note: '-', requestCode: '--', reason: '-', requestedAt: '--', orderStatus: 'Đã giao hàng', refundStatus: 'Đã hoàn tiền', disputeCount: 0 }
];

@Injectable({ providedIn: 'root' })
export class OrderService {
  // Replace this mock method with an HttpClient request when the order API is ready.
  getAll(): Observable<Order[]> { return of(SAMPLE_ORDERS.map(order => ({ ...order }))); }
}
