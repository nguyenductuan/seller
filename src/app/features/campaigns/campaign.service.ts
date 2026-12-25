import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { defer, map, Observable } from 'rxjs';
import { Campaign, CampaignApiItem, CampaignListResponse, CampaignPageInfo, CampaignProduct, CampaignProductDetail, CampaignSkuDetail } from './campaign.model';

interface CampaignMutationResponse {
  status?: number;
  message?: string;
}

interface CreateCampaignRequest {
  name: string;
  startTime: string;
  endTime: string;
  description: string;
  discount: number;
  total_stock: number;
  products: {
    productid: number;
    skus: {
      skuId: number;
      attribute: string;
      discountPrice: number;
      price: number;
      image: string;
      stock_campaign: number;
      status: 'ACTIVE' | 'INACTIVE';
    }[];
  }[];
}

@Injectable({ providedIn: 'root' })
export class CampaignService {
  private readonly endpoint = '/v1/campain';

  constructor(private readonly http: HttpClient) {}

  getAll(pageNo = 0, pageSize = 10, status = '', keyword = ''): Observable<{ campaigns: Campaign[]; pageInfo: CampaignPageInfo }> {
    let params = new HttpParams().set('pageNo', pageNo).set('pageSize', pageSize);
    if (status) params = params.set('status', this.toApiStatus(status));
    if (keyword.trim()) params = params.set('keyword', keyword.trim());

    return this.http.get<CampaignListResponse>(`${this.endpoint}/listcampain`, { params }).pipe(
      map(response => {
        this.assertMutationSuccess(response);
        const page = Array.isArray(response.data) ? null : response.data;
        const items = Array.isArray(response.data) ? response.data : response.data?.data;
        if (!Array.isArray(items)) {
          throw new Error('API danh sách chiến dịch trả về dữ liệu không đúng định dạng.');
        }
        const pageInfo = page?.pageInfo;
        return {
          campaigns: items.map(item => this.mapCampaign(item)),
          pageInfo: {
            pageNo: pageInfo?.pageNo ?? pageNo,
            pageSize: pageInfo?.pageSize ?? pageSize,
            totalCount: pageInfo?.totalCount ?? items.length,
            totalPage: pageInfo?.totalPage ?? (items.length ? 1 : 0)
          }
        };
      })
    );
  }

  create(campaign: Omit<Campaign, 'id'>): Observable<void> {
    return defer(() => this.http.post<CampaignMutationResponse>(`${this.endpoint}/add`, this.toCreateRequest(campaign))).pipe(
      map(response => this.assertMutationSuccess(response))
    );
  }

  end(id: string): Observable<void> {
    return defer(() => this.http.put<CampaignMutationResponse>(`${this.endpoint}/finish_campain/${this.toId(id)}`, null)).pipe(
      map(response => this.assertMutationSuccess(response))
    );
  }

  delete(id: string): Observable<void> {
    return defer(() => this.http.delete<CampaignMutationResponse>(`${this.endpoint}/deletecampain/${this.toId(id)}`)).pipe(
      map(response => this.assertMutationSuccess(response))
    );
  }

  private mapCampaign(campaign: CampaignApiItem): Campaign {
    const productDetails = this.mapProductDetails(campaign.product);
    return {
      id: String(campaign.id),
      name: campaign.name,
      image: '📦',
      product: productDetails.map(product => product.name).filter(Boolean).join(', ') || this.productNames(campaign.product),
      startAt: this.displayDate(campaign.startTime),
      endAt: this.displayDate(campaign.endTime),
      status: this.fromApiStatus(campaign.status),
      description: campaign.description ?? '',
      discountPercent: Number(campaign.discount ?? 0),
      productDetails,
      availableActions: campaign.availableActions ?? undefined
    };
  }

  private toCreateRequest(campaign: Omit<Campaign, 'id'>): CreateCampaignRequest {
    const products = campaign.products ?? [];
    const requestProducts = products.map(item => ({
      productid: this.toId(item.product.id),
      skus: item.skus.map(sku => {
        const status: 'ACTIVE' | 'INACTIVE' = sku.active ? 'ACTIVE' : 'INACTIVE';
        return {
          skuId: this.skuId(sku),
          attribute: sku.sku.attribute,
          discountPrice: Math.max(0, Math.round(sku.sku.price * (1 - (campaign.discountPercent ?? 0) / 100))),
          price: sku.sku.price,
          image: sku.sku.image_url || sku.sku.imageUrl || item.product.imageUrl || '',
          stock_campaign: sku.quantity,
          status
        };
      })
    })).filter(item => item.skus.length > 0);

    return {
      name: campaign.name,
      startTime: this.toApiDateTime(campaign.startAt),
      endTime: this.toApiDateTime(campaign.endAt),
      description: campaign.description ?? '',
      discount: campaign.discountPercent ?? 0,
      total_stock: requestProducts.reduce((total, item) =>
        total + item.skus.reduce((skuTotal, sku) => skuTotal + sku.stock_campaign, 0), 0),
      products: requestProducts
    };
  }

  private productNames(value: unknown): string {
    if (typeof value === 'string') return value;
    if (!Array.isArray(value)) return '';
    return value.map(item => {
      if (typeof item !== 'object' || item === null) return '';
      const product = item as { name?: unknown; productName?: unknown; product_name?: unknown };
      const name = product.name ?? product.productName ?? product.product_name;
      return typeof name === 'string' ? name : '';
    }).filter(Boolean).join(', ');
  }

  private mapProductDetails(value: unknown): CampaignProductDetail[] {
    if (!Array.isArray(value)) return [];
    return value.map((item): CampaignProductDetail | null => {
      if (typeof item === 'string') return { name: item, skus: [] };
      const record = this.asRecord(item);
      if (!record) return null;
      const product = this.asRecord(record['product']) ?? record;
      const id = this.firstString(product, 'productid', 'productId', 'id') ||
        this.firstString(record, 'productid', 'productId', 'id');
      const name = this.firstString(product, 'name', 'productName', 'product_name') ||
        this.firstString(record, 'name', 'productName', 'product_name') ||
        (id ? `Sản phẩm ${id}` : 'Sản phẩm');
      const skuValues = Array.isArray(record['skus'])
        ? record['skus']
        : Array.isArray(product['skus']) ? product['skus'] : [];
      return {
        id: id || undefined,
        name,
        skus: skuValues.map((skuValue): CampaignSkuDetail | null => {
          const sku = this.asRecord(skuValue);
          if (!sku) return null;
          const skuId = this.firstString(sku, 'skuId', 'sku_id', 'id');
          return {
            id: skuId || undefined,
            code: this.firstString(sku, 'skuCode', 'sku_code', 'code') || (skuId ? `SKU ${skuId}` : '—'),
            attribute: this.firstString(sku, 'attribute'),
            typeProduct: this.firstString(sku, 'typeProduct', 'type_product'),
            price: this.firstNumber(sku, 'price'),
            discountPrice: this.firstNumber(sku, 'discountPrice', 'discount_price'),
            stock: this.firstNumber(sku, 'stock'),
            campaignStock: this.firstNumber(sku, 'stock_campaign', 'stockCampaign', 'quantity'),
            status: this.firstString(sku, 'status')
          };
        }).filter((sku): sku is CampaignSkuDetail => sku !== null)
      };
    }).filter((product): product is CampaignProductDetail => product !== null);
  }

  private asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  }

  private firstString(record: Record<string, unknown>, ...keys: string[]): string {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'string' || typeof value === 'number') return String(value);
    }
    return '';
  }

  private firstNumber(record: Record<string, unknown>, ...keys: string[]): number | null {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
    }
    return null;
  }

  private fromApiStatus(status: string): Campaign['status'] {
    switch (status) {
      case 'PENDING': return 'Chờ duyệt';
      case 'ACTIVE': return 'Đang diễn ra';
      case 'FINISHED': return 'Đã kết thúc';
      case 'REJECTED': return 'Bị từ chối';
      default: throw new Error(`Trạng thái chiến dịch không được hỗ trợ: ${status}`);
    }
  }

  private toApiStatus(status: string): string {
    switch (status) {
      case 'Chờ duyệt': return 'PENDING';
      case 'Đang diễn ra': return 'ACTIVE';
      case 'Đã kết thúc': return 'FINISHED';
      case 'Bị từ chối': return 'REJECTED';
      default: return status;
    }
  }

  private displayDate(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
    if (!match) return value;
    const [, year, month, day, hour, minute] = match;
    return `${day}/${month}/${year}${hour ? ` ${hour}:${minute}` : ''}`;
  }

  private toApiDateTime(value: string): string {
    const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/.exec(value);
    if (!match) throw new Error('Thời gian chiến dịch không hợp lệ.');
    return `${match[1]}:${match[2] ?? '00'}`;
  }

  private skuId(sku: CampaignProduct['skus'][number]): number {
    const id = sku.sku.skuId ?? sku.sku.sku_id ?? sku.sku.id;
    if (!Number.isSafeInteger(id) || Number(id) <= 0) {
      throw new Error(`Không tìm thấy ID hợp lệ cho SKU ${sku.sku.sku_code}.`);
    }
    return Number(id);
  }

  private toId(id: string): number {
    const numericId = Number(id);
    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new Error('Mã chiến dịch hoặc sản phẩm không hợp lệ.');
    }
    return numericId;
  }

  private assertMutationSuccess(response: CampaignMutationResponse | CampaignListResponse): void {
    if (response.status !== undefined && response.status !== 200) {
      throw new Error(response.message || 'API không thể hoàn tất thao tác chiến dịch.');
    }
  }
}
