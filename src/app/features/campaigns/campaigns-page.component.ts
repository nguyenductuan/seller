import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Campaign, CampaignProduct, CampaignSku, CampaignSkuDetail, CampaignStatus } from './campaign.model';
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
  readonly statuses: CampaignStatus[] = ['Đang diễn ra', 'Chờ duyệt', 'Đã kết thúc', 'Bị từ chối'];
  pageSize = 20;
  readonly pageSizeOptions = [10, 20, 50];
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

  get pageNumbers(): number[] {
    const totalPages = Math.max(1, this.totalPage);
    const start = Math.max(0, Math.min(this.pageNo - 2, totalPages - 5));
    return Array.from({ length: Math.min(5, totalPages - start) }, (_, index) => start + index);
  }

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

  changePageSize(pageSize: number): void {
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.pageSize) return;
    this.pageSize = pageSize;
    this.pageNo = 0;
    this.loadCampaigns();
  }

  setDiscountPercent(value: number | null): void {
    this.discountPercent = value !== null && value > 100 ? 100 : value;
  }

  clampSkuQuantity(skuDraft: CampaignSku): void {
    const stock = Number(skuDraft.sku.stock);
    if (Number.isFinite(stock) && skuDraft.quantity > stock) {
      skuDraft.quantity = stock;
    }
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

  canEdit(campaign: Campaign): boolean {
    return campaign.availableActions?.some(action => /^EDIT$/i.test(action)) ?? false;
  }

  canCancel(campaign: Campaign): boolean {
    return campaign.availableActions?.some(action => /^CANCEL_APPROVAL$/i.test(action)) ?? false;
  }

  canView(campaign: Campaign): boolean {
    if (campaign.availableActions === undefined) return true;
    return campaign.availableActions.some(action => /VIEW|DETAIL|READ/i.test(action));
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
    this.productService.getAllPages(20, this.productKeyword).subscribe({
      next: products => {
        this.availableProducts = products.filter(product => product.status === 'Đã duyệt');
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
              active: sku.status.trim().toLocaleUpperCase('en') === 'ACTIVE',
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
    const campaignSkus = this.campaignProducts.flatMap(item => item.skus);
    if (!campaignSkus.length || campaignSkus.some(item =>
      !Number.isSafeInteger(item.quantity) || item.quantity <= 0 || item.quantity > Number(item.sku.stock)
    )) {
      this.createError = 'Hãy nhập số lượng áp dụng hợp lệ, không vượt tồn kho của SKU.';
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
      status: 'Chờ duyệt',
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

  skuStatusLabel(status: string | null | undefined): string {
    switch (status?.toUpperCase()) {
      case 'ACTIVE': return 'Đang hoạt động';
      case 'INACTIVE':
      case 'DISABLED': return 'Ngừng hoạt động';
      case 'PENDING': return 'Chờ duyệt';
      case 'REJECTED': return 'Bị từ chối';
      case 'FINISHED': return 'Đã kết thúc';
      default: return status || '—';
    }
  }

  skuStatusClass(status: string | null | undefined): string {
    switch (status?.toUpperCase()) {
      case 'ACTIVE': return 'campaign-sku-status-active';
      case 'INACTIVE':
      case 'DISABLED': return 'campaign-sku-status-inactive';
      case 'PENDING': return 'campaign-sku-status-pending';
      case 'REJECTED': return 'campaign-sku-status-rejected';
      default: return '';
    }
  }

  campaignDetailSkuVariant(sku: CampaignSkuDetail): string {
    return [sku.attribute, sku.typeProduct].filter(Boolean).join(' / ') || 'Mặc định';
  }

  campaignPrice(price: number, discountPercent = this.discountPercent ?? 0): number {
    return Math.max(0, Math.round(price * (1 - discountPercent / 100)));
  }

  get examplePrice(): number {
    return this.campaignProducts[0]?.skus[0]?.sku.price ?? 1000000;
  }

}
