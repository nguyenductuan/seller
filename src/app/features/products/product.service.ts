import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import {
  CreateProductRequest,
  Product,
  ProductApiItem,
  ProductDetailResponse,
  ProductImage,
  ProductListResponse,
  ProductPage,
  ProductSku,
  ProductStatus
} from './product.model';

interface ProductMutationResponse {
  code?: number;
  message?: string;
  errors?: unknown;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly endpoint = '/v1/product';

  constructor(private readonly http: HttpClient) {}

  getAll(pageNo = 0, pageSize = 10, keyword = ''): Observable<ProductPage> {
    let params = new HttpParams().set('pageNo', pageNo).set('pageSize', pageSize);
    if (keyword.trim()) params = params.set('keyword', keyword.trim());

    return this.http.get<ProductListResponse>(`${this.endpoint}/listproduct`, { params }).pipe(
      map(response => {
        const page = Array.isArray(response.data) ? null : response.data;
        const items = Array.isArray(response.data) ? response.data : response.data?.data;
        if (!Array.isArray(items)) {
          throw new Error('API danh sách sản phẩm trả về dữ liệu không đúng định dạng.');
        }
        const pageInfo = page?.pageInfo;
        const resolvedPageSize = pageInfo?.pageSize ?? pageSize;
        const totalCount = pageInfo?.totalCount ?? items.length;
        return {
          products: items.map(product => this.mapProduct(product)),
          pageNo: pageInfo?.pageNo ?? pageNo,
          pageSize: resolvedPageSize,
          totalCount,
          totalPage: pageInfo?.totalPage ?? Math.ceil(totalCount / resolvedPageSize)
        };
      })
    );
  }

  getAllPages(pageSize = 20, keyword = ''): Observable<Product[]> {
    return this.getAll(0, pageSize, keyword).pipe(
      expand(page => {
        const nextPage = page.pageNo + 1;
        return nextPage < page.totalPage ? this.getAll(nextPage, page.pageSize, keyword) : EMPTY;
      }),
      reduce((products, page) => products.concat(page.products), [] as Product[])
    );
  }

  getById(id: string): Observable<Product> {
    return this.http.get<ProductDetailResponse>(`${this.endpoint}/detail/${this.toId(id)}`).pipe(
      map(response => {
        this.assertApiSuccess(response);
        if (!response?.data || typeof response.data !== 'object') {
          throw new Error('API chi tiết sản phẩm trả về dữ liệu không đúng định dạng.');
        }
        return this.mapProduct(response.data);
      })
    );
  }

  create(request: CreateProductRequest): Observable<void> {
    return this.http.post<ProductMutationResponse>(`${this.endpoint}/addProduct`, request).pipe(
      map(response => this.assertApiSuccess(response))
    );
  }

  update(id: string, request: CreateProductRequest): Observable<void> {
    return this.http.put<ProductMutationResponse>(`${this.endpoint}/editProduct/${this.toId(id)}`, request).pipe(
      map(response => this.assertApiSuccess(response))
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<ProductMutationResponse>(`${this.endpoint}/deleteProduct/${this.toId(id)}`).pipe(
      map(response => this.assertApiSuccess(response))
    );
  }

  private mapProduct(product: ProductApiItem): Product {
    const status = product.status?.trim().toLocaleLowerCase('vi') ?? '';
    const mappedStatus: ProductStatus = ['inactive', 'disabled', 'stopped', 'rejected', 'ngừng bán', 'từ chối'].includes(status)
      ? 'Từ chối'
      : ['active', 'enabled', 'approved', 'đang bán', 'đã duyệt'].includes(status)
        ? 'Đã duyệt'
        : ['pending_approval', 'pending', 'chờ duyệt'].includes(status)
          ? 'Chờ duyệt'
          : '—';
    const timestamp = new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Ho_Chi_Minh'
    });
    const formatDate = (value: string | null | undefined): string => {
      if (!value) return '—';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : timestamp.format(date).replace(',', '');
    };
    const skus = (product.skus ?? []).map(sku => {
      const skuId = sku.skuId ?? sku.sku_id ?? sku.id;
      const skuCode = sku.sku_code || sku.skuCode || '';
      return {
        ...sku,
        id: sku.id ?? skuId,
        skuId,
        sku_id: sku.sku_id ?? skuId,
        sku_code: skuCode,
        skuCode: sku.skuCode ?? skuCode
      };
    });
    const images = this.parseImages(product.images ?? product.jsonImages);
    const medias = this.parseImages(product.medias ?? product.jsonMedias);
    const category = product.typeProductsName || product.type_products_name ||
      product.typeProducts?.map(type => type.name).join(', ') ||
      product.type_products?.map(type => type.name).join(', ') || '';

    return {
      id: String(product.id),
      name: product.name,
      description: product.description ?? '',
      image: '',
      imageUrl: product.firstImage || product.first_image || images[0]?.url || '',
      imageTone: 'lavender',
      skuCount: product.skuCount ?? product.sku_count ?? skus.length,
      category,
      sold: product.totalSolid ?? null,
      stock: product.totalStock ?? product.total_stock ?? product.stock ?? skus.reduce((total, sku) => total + Number(sku.stock || 0), 0),
      reserved: null,
      discount: null,
      createdAt: formatDate(product.createdAt ?? product.created_at),
      updatedAt: formatDate(product.updatedAt ?? product.updated_at),
      status: mappedStatus,
      images,
      medias,
      skus,
      api: product
    };
  }

  private parseImages(value: string | ProductImage[] | null | undefined): ProductImage[] {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    const parsed: unknown = JSON.parse(value);
    const isProductImage = (item: unknown): item is ProductImage =>
      typeof item === 'object' && item !== null &&
      'type' in item && typeof item.type === 'string' &&
      'url' in item && typeof item.url === 'string' &&
      (!('sort_order' in item) || typeof item.sort_order === 'number');
    if (!Array.isArray(parsed) || !parsed.every(isProductImage)) {
      throw new Error('API sản phẩm trả về danh sách ảnh không đúng định dạng.');
    }
    return parsed;
  }

  private assertApiSuccess(response: ProductMutationResponse): void {
    if ((response.code !== undefined && response.code !== 200) || response.errors) {
      throw new Error(response.message || 'API không thể hoàn tất thao tác sản phẩm.');
    }
  }

  private toId(id: string): number {
    const productId = Number(id);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      throw new Error('Mã sản phẩm không hợp lệ.');
    }
    return productId;
  }
}
