export type ProductStatus = 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối' | '—';

export interface ProductImage {
  type: string;
  url: string;
  sort_order?: number;
}

export interface ProductSku {
  id?: number;
  skuId?: number;
  sku_id?: number;
  attribute: string;
  type_product: string;
  typeProduct?: string;
  image_url: string;
  imageUrl?: string;
  sku_code: string;
  skuCode?: string;
  price: number;
  stock: number;
  weight_gram: string;
  weightGram?: string;
  length_cm: string;
  lengthCm?: string;
  width_cm: string;
  widthCm?: string;
  height_cm: string;
  heightCm?: string;
  status: string;
  attrIndex?: string;
  typeProductIndex?: number | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  image: string;
  imageUrl: string;
  imageTone: string;
  skuCount: number;
  category: string;
  sold: number | null;
  stock: number;
  reserved: number | null;
  discount: number | null;
  createdAt: string;
  updatedAt: string;
  status: ProductStatus;
  images: ProductImage[];
  medias: ProductImage[];
  skus: ProductSku[];
  api: ProductApiItem;
}

export interface ProductApiItem {
  id: number;
  name: string;
  description?: string | null;
  stock?: number;
  totalSolid?: number | null;
  images?: ProductImage[] | null;
  jsonImages?: string | ProductImage[] | null;
  medias?: ProductImage[] | null;
  jsonMedias?: string | ProductImage[] | null;
  attributes?: { name: string }[] | null;
  jsonAttributes?: { name: string }[] | null;
  attributesName?: string | null;
  attributes_name?: string | null;
  jsonAttributesName?: string | null;
  firstImage?: string | null;
  first_image?: string | null;
  skuCount?: number;
  sku_count?: number;
  totalStock?: number | null;
  total_stock?: number;
  createdAt?: string | null;
  created_at?: string | null;
  updatedAt?: string | null;
  updated_at?: string | null;
  typeProducts?: { name: string }[] | null;
  type_products?: { name: string }[] | null;
  typeProductsName?: string | null;
  type_products_name?: string | null;
  skus?: ProductSku[] | null;
  status?: string | null;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  stock: number;
  images: ProductImage[];
  medias: ProductImage[];
  attributes: { name: string }[];
  attributesName: string;
  typeProducts: { name: string }[];
  typeProductsName: string;
  skus: ProductSkuCreateRequest[];
  status: string;
}

export interface ProductSkuCreateRequest {
  attribute: string;
  typeProduct: string;
  imageUrl: string;
  skuCode: string;
  price: number;
  stock: number;
  weightGram: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  status: string;
  attrIndex: string;
  typeProductIndex: number;
}

export interface ProductListResponse {
  data: {
    pageInfo?: {
      pageNo: number;
      pageSize: number;
      totalCount: number;
      totalPage: number;
    };
    data: ProductApiItem[];
  } | ProductApiItem[];
}

export interface ProductDetailResponse {
  code?: number;
  message?: string;
  errors?: unknown;
  data: ProductApiItem;
}

export interface ProductPage {
  products: Product[];
  pageNo: number;
  pageSize: number;
  totalCount: number;
  totalPage: number;
}
