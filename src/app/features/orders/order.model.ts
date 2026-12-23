export type OrderStatus = 'Đã huỷ' | 'Đã giao hàng' | 'Chờ chuẩn bị hàng' | 'Đang giao hàng' | 'Chờ thanh toán' | 'Chờ giao hàng' | 'Trả hàng' | 'Đã hoàn thành';

export interface Order {
  id: number;
  customer: string;
  product: string;
  variant: string;
  image: string;
  quantity: number;
  total: number;
  shippingCode: string;
  createdAt: string;
  status: OrderStatus;
  note: string;
  requestCode: string;
  reason: string;
  requestedAt: string;
  orderStatus: string;
  refundStatus: string;
  disputeCount: number;
  shippingRecipient?: string;
  shippingPhone?: string;
  shippingAddress?: string;
  carrier?: string;
  pickupLocation?: string;
  sellerDiscount?: number;
  sellerShippingFee?: number;
  serviceFee?: number;
  buyerShippingFee?: number;
  buyerVoucher?: number;
}
