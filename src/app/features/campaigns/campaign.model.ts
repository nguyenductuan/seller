import { Product, ProductSku } from '../products/product.model';

export type CampaignStatus = 'Đang diễn ra' | 'Chờ duyệt' | 'Đã kết thúc' | 'Bị từ chối';

export interface CampaignSku {
  sku: ProductSku;
  active: boolean;
  quantity: number;
}

export interface CampaignProduct {
  product: Product;
  skus: CampaignSku[];
}

export interface CampaignProductDetail {
  id?: string;
  name: string;
  skus: CampaignSkuDetail[];
}

export interface CampaignSkuDetail {
  id?: string;
  code: string;
  attribute: string;
  typeProduct: string;
  price: number | null;
  discountPrice: number | null;
  stock: number | null;
  campaignStock: number | null;
  status: string;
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
  productDetails?: CampaignProductDetail[];
  availableActions?: string[];
}

export interface CampaignApiItem {
  id: number;
  name: string;
  description?: string | null;
  product?: unknown;
  availableActions?: string[] | null;
  startTime: string;
  endTime: string;
  status: string;
  discount?: number | string | null;
}

export interface CampaignPageInfo {
  pageNo: number;
  pageSize: number;
  totalCount: number;
  totalPage: number;
}

export interface CampaignListResponse {
  status?: number;
  message?: string;
  data?: {
    pageInfo?: Partial<CampaignPageInfo>;
    data?: CampaignApiItem[];
  } | CampaignApiItem[];
}
