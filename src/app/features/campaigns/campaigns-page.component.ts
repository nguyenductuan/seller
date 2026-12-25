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
  readonly statuses: CampaignStatus[] = ['Đang diễn ra', 'Lưu nháp', 'Đã kết thúc', 'Bị từ chối'];
  readonly pageSize = 10;
  pageNo = 0;
  totalCount = 0;
  totalPage = 0;
  listLoading = false;
  listError = '';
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
  viewingCampaign: Campaign | null = null;

  constructor(
    private readonly campaignService: CampaignService,
    private readonly productService: ProductService
  ) {}

  ngOnInit(): void { this.loadCampaigns(); }

  loadCampaigns(resetPage = false): void {
    if (resetPage) this.pageNo = 0;
    this.listLoading = true;
    this.listError = '';
    this.campaignService.getAll(this.pageNo, this.pageSize, this.status, this.keyword).subscribe({
      next: result => {
        this.campaigns = result.campaigns;
        this.pageNo = result.pageInfo.pageNo;
        this.totalCount = result.pageInfo.totalCount;
        this.totalPage = result.pageInfo.totalPage;
        this.listLoading = false;
      },
      error: error => {
        console.error('Không thể tải danh sách chiến dịch.', error);
        this.listError = 'Không thể tải danh sách chiến dịch. Vui lòng thử lại.';
        this.listLoading = false;
      }
    });
  }

  changePage(pageNo: number): void {
    if (pageNo < 0 || (this.totalPage > 0 && pageNo >= this.totalPage)) return;
    this.pageNo = pageNo;
    this.loadCampaigns();
  }

  reset(): void {
    this.keyword = '';
    this.status = '';
    this.loadCampaigns(true);
  }

  canFinish(campaign: Campaign): boolean {
    if (campaign.availableActions === undefined) return campaign.status !== 'Đã kết thúc';
    return campaign.availableActions.some(action => /FINISH|END/i.test(action));
  }

  canDelete(campaign: Campaign): boolean {
    if (campaign.availableActions === undefined) return true;
    return campaign.availableActions.some(action => /DELETE|REMOVE/i.test(action));
  }

  openCreate(): void {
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
  }

  viewCampaign(campaign: Campaign): void {
    this.viewingCampaign = campaign;
  }

  endCampaign(campaign: Campaign): void {
    if (!window.confirm(`Bạn có chắc muốn kết thúc chiến dịch "${campaign.name}"?`)) return;
    this.campaignService.end(campaign.id).subscribe({
      next: () => this.loadCampaigns(),
      error: error => {
        console.error('Không thể kết thúc chiến dịch.', error);
        this.createError = 'Không thể kết thúc chiến dịch. Vui lòng thử lại.';
      }
    });
  }

  deleteCampaign(campaign: Campaign): void {
    if (!window.confirm(`Bạn có chắc muốn xóa chiến dịch "${campaign.name}"?`)) return;
    this.campaignService.delete(campaign.id).subscribe({
      next: () => this.loadCampaigns(),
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
    if (!this.campaignProducts.length) {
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
    const campaign: Omit<Campaign, 'id'> = {
      name: this.campaignName.trim(),
      description: this.campaignDescription.trim(),
      discountPercent: this.discountPercent,
      image: this.campaignProducts[0]?.product.image || '📦',
      product: this.campaignProducts.map(item => item.product.name).join(', '),
      startAt: this.campaignStart,
      endAt: this.campaignEnd,
      status: 'Lưu nháp',
      products: this.campaignProducts
    };
    this.campaignService.create(campaign).subscribe({
      next: () => {
        this.saving = false;
        this.creating = false;
        this.loadCampaigns(true);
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

}
