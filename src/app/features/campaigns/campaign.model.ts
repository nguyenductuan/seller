import { Product, ProductSku } from '../products/product.model';

export type CampaignStatus = 'Đang diễn ra' | 'Lưu nháp' | 'Đã kết thúc';

export interface CampaignSku {
  sku: ProductSku;
  included: boolean;
  quantity: number;
}

export interface CampaignProduct {
  product: Product;
  skus: CampaignSku[];
}

export interface Campaign {
  id: string;
  name: string;
  image: string;
  product: string;
  startAt: string;
  endAt: string;
  status: CampaignStatus;
  description?: string;
  discountPercent?: number;
  products?: CampaignProduct[];
}
