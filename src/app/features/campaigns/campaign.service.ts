import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Campaign } from './campaign.model';

const SAMPLE_CAMPAIGNS: Campaign[] = [
  { id: 'CMP-2026-018', name: 'Tên campaign *', image: '🏞️', product: '[SP Seller] Test ảnh ngày mới', startAt: '14/10/2026', endAt: '17/10/2026', status: 'Đang diễn ra' },
  { id: 'CMP-2026-017', name: 'aaaaaaaaaaaaaaa', image: '🧥', product: 'Quần áo mùa đông', startAt: '14/10/2026', endAt: '17/10/2026', status: 'Đang diễn ra' },
  { id: 'CMP-2026-016', name: 'Thông tin chiến dịch', image: '👚', product: 'sản phẩm nhiều SKU', startAt: '08/10/2026', endAt: '11/10/2026', status: 'Lưu nháp' },
  { id: 'CMP-2026-015', name: 'aaaaaaaaaaaaaaa', image: '🧥', product: 'Quần áo mùa đông', startAt: '08/10/2026', endAt: '11/10/2026', status: 'Đã kết thúc' },
  { id: 'CMP-2026-014', name: 'Chiến dịch mới', image: '👟', product: 'Sản phẩm ngày mới 24', startAt: '08/10/2026', endAt: '11/10/2026', status: 'Đã kết thúc' },
  { id: 'CMP-2026-013', name: 'CP lộc test', image: '🧧', product: 'Lộc test sp', startAt: '08/10/2026', endAt: '11/10/2026', status: 'Đã kết thúc' },
  { id: 'CMP-2026-012', name: 'sản phẩm không có phân loại', image: '🪴', product: 'sản phẩm không có phân loại', startAt: '08/10/2026', endAt: '11/10/2026', status: 'Đã kết thúc' },
  { id: 'CMP-2026-011', name: 'Tên campaign * 123 456', image: '🧥', product: 'sản phẩm test 12abc', startAt: '07/10/2026', endAt: '10/10/2026', status: 'Lưu nháp' },
  { id: 'CMP-2026-010', name: 'Tên campaign *', image: '🧳', product: '[Seller]Sản phẩm nhiều SKU', startAt: '07/10/2026', endAt: '10/10/2026', status: 'Đã kết thúc' },
  { id: 'CMP-2026-009', name: 'Tên campaign *', image: '🏞️', product: '[SP Seller] Test ảnh ngày mới', startAt: '07/10/2026', endAt: '10/10/2026', status: 'Đã kết thúc' }
];

@Injectable({ providedIn: 'root' })
export class CampaignService {
  private campaigns = SAMPLE_CAMPAIGNS.map(campaign => ({ ...campaign }));

  // Replace this mock method with an HttpClient request when the campaign API is ready.
  getAll(): Observable<Campaign[]> { return of(this.campaigns.map(campaign => this.clone(campaign))); }

  create(campaign: Omit<Campaign, 'id'>): Observable<Campaign> {
    const created = this.clone({ ...campaign, id: `CMP-${Date.now()}` });
    this.campaigns = [created, ...this.campaigns];
    return of(this.clone(created));
  }

  update(campaign: Campaign): Observable<Campaign> {
    const index = this.campaigns.findIndex(item => item.id === campaign.id);
    if (index < 0) throw new Error('Không tìm thấy chiến dịch cần cập nhật.');
    const updated = this.clone(campaign);
    this.campaigns = this.campaigns.map(item => item.id === campaign.id ? updated : item);
    return of(this.clone(updated));
  }

  end(id: string): Observable<Campaign> {
    const campaign = this.campaigns.find(item => item.id === id);
    if (!campaign) throw new Error('Không tìm thấy chiến dịch cần kết thúc.');
    return this.update({ ...campaign, status: 'Đã kết thúc' });
  }

  delete(id: string): Observable<void> {
    if (!this.campaigns.some(item => item.id === id)) throw new Error('Không tìm thấy chiến dịch cần xóa.');
    this.campaigns = this.campaigns.filter(item => item.id !== id);
    return of(void 0);
  }

  private clone(campaign: Campaign): Campaign {
    return {
      ...campaign,
      products: campaign.products?.map(item => ({
        product: { ...item.product },
        skus: item.skus.map(sku => ({ ...sku, sku: { ...sku.sku } }))
      }))
    };
  }
}
