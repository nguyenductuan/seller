import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Campaign, CampaignProduct, CampaignStatus } from './campaign.model';
import { CampaignService } from './campaign.service';
import { Product } from '../products/product.model';
import { ProductService } from '../products/product.service';

@Component({
  selector: 'app-campaigns-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './campaigns-page.component.html'
})
export class CampaignsPageComponent implements OnInit {
  campaigns: Campaign[] = [];
  keyword = '';
  status = '';
  readonly statuses: CampaignStatus[] = ['Đang diễn ra', 'Lưu nháp', 'Đã kết thúc'];
  creating = false;
  productPickerOpen = false;
  productLoading = false;
  saving = false;
  productError = '';
  createError = '';
  productKeyword = '';
  availableProducts: Product[] = [];
  selectedProductIds = new Set<string>();
  campaignName = '';
  campaignDescription = '';
  discountPercent: number | null = 0;
  campaignStart = '';
  campaignEnd = '';
  campaignProducts: CampaignProduct[] = [];
  editingCampaignId: string | null = null;
  viewingCampaign: Campaign | null = null;

  constructor(
    private readonly campaignService: CampaignService,
    private readonly productService: ProductService
  ) {}

  ngOnInit(): void { this.campaignService.getAll().subscribe(campaigns => this.campaigns = campaigns); }

  get filteredCampaigns(): Campaign[] {
    const query = this.keyword.trim().toLocaleLowerCase('vi');
    return this.campaigns.filter(campaign =>
      (!query || campaign.name.toLocaleLowerCase('vi').includes(query) || campaign.product.toLocaleLowerCase('vi').includes(query) || campaign.id.toLocaleLowerCase('vi').includes(query)) &&
      (!this.status || campaign.status === this.status)
    );
  }

  reset(): void { this.keyword = ''; this.status = ''; }

  openCreate(): void {
    this.editingCampaignId = null;
    this.campaignName = '';
    this.campaignDescription = '';
    this.discountPercent = 0;
    this.campaignStart = '';
    this.campaignEnd = '';
    this.campaignProducts = [];
    this.createError = '';
    this.creating = true;
  }

  cancelCreate(): void {
    this.creating = false;
    this.productPickerOpen = false;
    this.createError = '';
    this.editingCampaignId = null;
  }

  viewCampaign(campaign: Campaign): void {
    this.viewingCampaign = campaign;
  }

  editViewedCampaign(): void {
    const campaign = this.viewingCampaign;
    if (!campaign) return;
    this.viewingCampaign = null;
    this.editCampaign(campaign);
  }

  editCampaign(campaign: Campaign): void {
    this.editingCampaignId = campaign.id;
    this.campaignName = campaign.name;
    this.campaignDescription = campaign.description ?? '';
    this.discountPercent = campaign.discountPercent ?? 0;
    this.campaignStart = this.dateTimeInput(campaign.startAt);
    this.campaignEnd = this.dateTimeInput(campaign.endAt);
    this.campaignProducts = campaign.products?.map(item => ({
      product: { ...item.product },
      skus: item.skus.map(sku => ({ ...sku, sku: { ...sku.sku } }))
    })) ?? [];
    this.createError = '';
    this.creating = true;
  }

  endCampaign(campaign: Campaign): void {
    if (!window.confirm(`Bạn có chắc muốn kết thúc chiến dịch "${campaign.name}"?`)) return;
    this.campaignService.end(campaign.id).subscribe({
      next: updated => {
        this.campaigns = this.campaigns.map(item => item.id === updated.id ? updated : item);
      },
      error: error => {
        console.error('Không thể kết thúc chiến dịch.', error);
        this.createError = 'Không thể kết thúc chiến dịch. Vui lòng thử lại.';
      }
    });
  }

  deleteCampaign(campaign: Campaign): void {
    if (!window.confirm(`Bạn có chắc muốn xóa chiến dịch "${campaign.name}"?`)) return;
    this.campaignService.delete(campaign.id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(item => item.id !== campaign.id);
      },
      error: error => {
        console.error('Không thể xóa chiến dịch.', error);
        this.createError = 'Không thể xóa chiến dịch. Vui lòng thử lại.';
      }
    });
  }

  openProductPicker(): void {
    this.productPickerOpen = true;
    this.productKeyword = '';
    this.selectedProductIds.clear();
    this.searchProducts();
  }

  searchProducts(): void {
    this.productLoading = true;
    this.productError = '';
    this.productService.getAll(0, 20, this.productKeyword).subscribe({
      next: page => {
        this.availableProducts = page.products;
        this.productLoading = false;
      },
      error: error => {
        console.error('Không thể tải sản phẩm cho chiến dịch.', error);
        this.productError = 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.';
        this.productLoading = false;
      }
    });
  }

  toggleProduct(product: Product, checked: boolean): void {
    if (checked) this.selectedProductIds.add(product.id);
    else this.selectedProductIds.delete(product.id);
  }

  isProductAdded(productId: string): boolean {
    return this.campaignProducts.some(item => item.product.id === productId);
  }

  addSelectedProducts(): void {
    const products = this.availableProducts.filter(product =>
      this.selectedProductIds.has(product.id) &&
      !this.campaignProducts.some(item => item.product.id === product.id)
    );
    if (!products.length) {
      this.productError = 'Vui lòng chọn ít nhất một sản phẩm mới.';
      return;
    }

    this.productLoading = true;
    this.productError = '';
    forkJoin(products.map(product => this.productService.getById(product.id))).subscribe({
      next: details => {
        this.campaignProducts = [
          ...this.campaignProducts,
          ...details.map(product => ({
            product,
            skus: product.skus.map(sku => ({
              sku,
              included: true,
              quantity: Math.min(Number(sku.stock) || 0, 1)
            }))
          }))
        ];
        this.productLoading = false;
        this.productPickerOpen = false;
        this.selectedProductIds.clear();
      },
      error: error => {
        console.error('Không thể tải SKU sản phẩm cho chiến dịch.', error);
        this.productError = 'Không thể tải chi tiết sản phẩm. Vui lòng thử lại.';
        this.productLoading = false;
      }
    });
  }

  removeCampaignProduct(productId: string): void {
    this.campaignProducts = this.campaignProducts.filter(item => item.product.id !== productId);
  }

  saveCampaign(): void {
    this.createError = '';
    if (!this.campaignName.trim()) {
      this.createError = 'Vui lòng nhập tên chiến dịch.';
      return;
    }
    if (this.discountPercent === null || !Number.isFinite(this.discountPercent) || this.discountPercent < 0 || this.discountPercent > 100) {
      this.createError = 'Mức giảm giá phải nằm trong khoảng 0–100%.';
      return;
    }
    if (!this.campaignStart || !this.campaignEnd || new Date(this.campaignStart) >= new Date(this.campaignEnd)) {
      this.createError = 'Vui lòng chọn thời gian kết thúc sau thời gian bắt đầu.';
      return;
    }
    if (!this.campaignProducts.length && !this.editingCampaignId) {
      this.createError = 'Vui lòng thêm ít nhất một sản phẩm vào chiến dịch.';
      return;
    }
    const includedSkus = this.campaignProducts.flatMap(item => item.skus.filter(sku => sku.included));
    if ((this.campaignProducts.length && !includedSkus.length) || includedSkus.some(item =>
      !Number.isSafeInteger(item.quantity) || item.quantity <= 0 || item.quantity > Number(item.sku.stock)
    )) {
      this.createError = 'Hãy chọn SKU tham gia và nhập số lượng áp dụng hợp lệ, không vượt tồn kho.';
      return;
    }

    this.saving = true;
    const existingCampaign = this.campaigns.find(item => item.id === this.editingCampaignId);
    const campaign: Omit<Campaign, 'id'> = {
      name: this.campaignName.trim(),
      description: this.campaignDescription.trim(),
      discountPercent: this.discountPercent,
      image: this.campaignProducts[0]?.product.image || existingCampaign?.image || '📦',
      product: this.campaignProducts.length
        ? this.campaignProducts.map(item => item.product.name).join(', ')
        : existingCampaign?.product ?? '',
      startAt: this.formatDate(this.campaignStart),
      endAt: this.formatDate(this.campaignEnd),
      status: existingCampaign?.status ?? 'Lưu nháp',
      products: this.campaignProducts.length ? this.campaignProducts : existingCampaign?.products
    };
    const save$ = this.editingCampaignId
      ? this.campaignService.update({ ...campaign, id: this.editingCampaignId })
      : this.campaignService.create(campaign);
    save$.subscribe({
      next: created => {
        this.campaigns = this.editingCampaignId
          ? this.campaigns.map(item => item.id === created.id ? created : item)
          : [created, ...this.campaigns];
        this.saving = false;
        this.creating = false;
        this.editingCampaignId = null;
      },
      error: error => {
        console.error('Không thể lưu chiến dịch.', error);
        this.createError = 'Không thể lưu chiến dịch. Vui lòng thử lại.';
        this.saving = false;
      }
    });
  }

  skuVariant(sku: Product['skus'][number]): string {
    return [sku.attribute, sku.type_product].filter(Boolean).join(' / ') || 'Mặc định';
  }

  campaignPrice(price: number, discountPercent = this.discountPercent ?? 0): number {
    return Math.max(0, Math.round(price * (1 - discountPercent / 100)));
  }

  get examplePrice(): number {
    return this.campaignProducts[0]?.skus[0]?.sku.price ?? 1000000;
  }

  private formatDate(value: string): string {
    const [year, month, day] = value.slice(0, 10).split('-');
    return `${day}/${month}/${year}`;
  }

  private dateTimeInput(value: string): string {
    if (value.includes('T')) return value.slice(0, 16);
    const [day, month, year] = value.split('/');
    return year && month && day ? `${year}-${month}-${day}T00:00` : '';
  }
}
