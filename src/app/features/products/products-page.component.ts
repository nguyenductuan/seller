import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CreateProductRequest, Product, ProductImage, ProductPage, ProductSku, ProductStatus } from './product.model';
import { ProductService } from './product.service';

interface ProductSkuDraft {
  code: string;
  attribute: string;
  typeProduct: string;
  attrIndex: number | null;
  typeProductIndex: number | null;
  price: number;
  stock: number;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  active: boolean;
}

interface ProductAttributeDraft {
  name: string;
  values: string[];
}

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products-page.component.html',
  styleUrl: './products-page.component.css'
})
export class ProductsPageComponent implements OnInit {
  products: Product[] = [];
  loading = false;
  loadError = '';
  detailLoading = false;
  detailError = '';
  saving = false;
  readonly categories = ['Vé, phiếu giảm giá & dịch vụ', 'Máy tính & phụ kiện', 'Ô tô', 'Xe máy', 'Du lịch & hành lý', 'Nhà cửa & đời sống', 'Thời trang'];
  keyword = '';
  selectedCategory = '';
  selectedStatus: ProductStatus | '' = '';
  fromDate = '';
  toDate = '';
  applied = false;
  pageNo = 0;
  pageSize = 10;
  pageInfo: ProductPage = { products: [], pageNo: 0, pageSize: 10, totalCount: 0, totalPage: 0 };
  modalMode: 'add' | 'view' | 'edit' | null = null;
  selectedProduct: Product | null = null;
  draft = { name: '', category: '', skuCount: 1, stock: 0 };
  createTab: 'basic' | 'detail' | 'sales' = 'basic';
  createForm = this.emptyCreateForm();
  productAttributes: ProductAttributeDraft[] = [];
  skuRows: ProductSkuDraft[] = [this.createSkuRow(1)];
  feedback = '';

  constructor(private readonly productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  get filteredProducts(): Product[] {
    const query = this.keyword.trim().toLocaleLowerCase('vi');
    return this.products.filter(product => {
      const created = this.dateValue(product.createdAt);
      return (!query || product.name.toLocaleLowerCase('vi').includes(query) || product.id.includes(query)) &&
        (!this.selectedCategory || product.category === this.selectedCategory) &&
        (!this.selectedStatus || product.status === this.selectedStatus) &&
        (!this.fromDate || created >= this.fromDate) && (!this.toDate || created <= this.toDate);
    });
  }

  get categoryOptions(): string[] {
    return [...new Set([...this.categories, ...this.products.map(product => product.category).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'vi'));
  }

  applyFilters(): void {
    this.applied = true;
    this.pageNo = 0;
    this.loadProducts();
  }

  resetFilters(): void {
    this.keyword = '';
    this.selectedCategory = '';
    this.selectedStatus = '';
    this.fromDate = '';
    this.toDate = '';
    this.applied = false;
    this.pageNo = 0;
    this.loadProducts();
  }

  changePage(pageNo: number): void {
    if (pageNo < 0 || pageNo >= this.pageInfo.totalPage || pageNo === this.pageNo) return;
    this.pageNo = pageNo;
    this.loadProducts();
  }

  openAdd(): void {
    this.selectedProduct = null;
    this.draft = { name: '', category: '', skuCount: 1, stock: 0 };
    this.createForm = this.emptyCreateForm();
    this.productAttributes = [];
    this.skuRows = [this.createSkuRow(1)];
    this.createTab = 'basic';
    this.modalMode = 'add';
  }

  openProduct(product: Product, mode: 'view' | 'edit'): void {
    this.selectedProduct = product;
    this.draft = { name: product.name, category: product.category, skuCount: product.skuCount, stock: product.stock };
    this.modalMode = mode;
    this.detailLoading = true;
    this.detailError = '';
    this.productService.getById(product.id).subscribe({
      next: detail => {
        if (this.modalMode !== mode || this.selectedProduct?.id !== product.id) return;
        this.selectedProduct = detail;
        this.draft = { name: detail.name, category: detail.category, skuCount: detail.skuCount, stock: detail.stock };
        this.detailLoading = false;
      },
      error: error => {
        if (this.modalMode !== mode || this.selectedProduct?.id !== product.id) return;
        console.error('Không thể tải chi tiết sản phẩm.', error);
        this.detailError = 'Không thể tải chi tiết sản phẩm. Vui lòng thử lại.';
        this.detailLoading = false;
      }
    });
  }

  saveProduct(): void {
    const mode = this.modalMode;
    const name = (mode === 'add' ? this.createForm.name : this.draft.name).trim();
    const category = this.draft.category;
    if (!mode || mode === 'view' || !name || (mode === 'edit' && !category) || this.saving) return;

    let request: CreateProductRequest;
    try {
      request = mode === 'add' ? this.buildCreateRequest(name) : this.buildUpdateRequest(name, category);
    } catch (error) {
      this.feedback = this.errorMessage(error);
      return;
    }

    this.saving = true;
    this.feedback = '';
    const productId = this.selectedProduct?.id;
    if (mode === 'edit' && !productId) {
      this.feedback = 'Không tìm thấy sản phẩm cần cập nhật.';
      this.saving = false;
      return;
    }
    const request$ = mode === 'add'
      ? this.productService.create(request)
      : this.productService.update(productId ?? '', request);
    request$.subscribe({
      next: () => {
        this.saving = false;
        this.feedback = mode === 'add' ? 'Đã thêm sản phẩm.' : 'Đã cập nhật sản phẩm.';
        this.pageNo = mode === 'add' ? 0 : this.pageNo;
        this.closeModal();
        this.loadProducts();
      },
      error: error => {
        console.error('Không thể lưu sản phẩm.', error);
        this.feedback = `Không thể lưu sản phẩm. ${this.errorMessage(error)}`;
        this.saving = false;
      }
    });
  }

  deleteProduct(product: Product): void {
    this.productService.delete(product.id).subscribe({
      next: () => {
        this.feedback = 'Đã xóa sản phẩm.';
        if (this.products.length === 1 && this.pageNo > 0) this.pageNo -= 1;
        this.loadProducts();
      },
      error: error => {
        console.error('Không thể xóa sản phẩm.', error);
        this.feedback = `Không thể xóa sản phẩm. ${this.errorMessage(error)}`;
      }
    });
  }

  importProducts(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.feedback = `Đã chọn tệp ${file.name} để nhập sản phẩm.`;
    input.value = '';
  }

  addAttribute(): void {
    if (this.productAttributes.length >= 2) return;
    this.productAttributes = [...this.productAttributes, { name: '', values: [''] }];
    this.generateSkus();
  }

  removeAttribute(index: number): void {
    this.productAttributes = this.productAttributes.filter((_, itemIndex) => itemIndex !== index);
    this.generateSkus();
  }

  addAttributeOption(attributeIndex: number): void {
    const attribute = this.productAttributes[attributeIndex];
    if (!attribute) return;
    attribute.values = [...attribute.values, ''];
    this.generateSkus();
  }

  removeAttributeOption(attributeIndex: number, optionIndex: number): void {
    const attribute = this.productAttributes[attributeIndex];
    if (!attribute) return;
    attribute.values = attribute.values.length > 1
      ? attribute.values.filter((_, index) => index !== optionIndex)
      : [''];
    this.generateSkus();
  }

  generateSkus(): void {
    const attributeGroups = this.productAttributes.map(attribute => ({
      name: attribute.name.trim(),
      values: [...new Set(attribute.values.map(value => value.trim()).filter(Boolean))]
    }));
    const attributeVariants = attributeGroups[0]?.values ?? [];
    const typeProductVariants = attributeGroups[1]?.values ?? [];
    const variants = attributeVariants.length || typeProductVariants.length
      ? (attributeVariants.length ? attributeVariants : ['']).flatMap((attribute, attrIndex) =>
        (typeProductVariants.length ? typeProductVariants : ['']).map((typeProduct, typeProductIndex) => ({
          attribute,
          typeProduct,
          attrIndex: attributeVariants.length ? attrIndex : null,
          typeProductIndex: typeProductVariants.length ? typeProductIndex : null
        })))
      : [{ attribute: '', typeProduct: '', attrIndex: null, typeProductIndex: null }];
    this.skuRows = variants.map((variant, index) => ({
      ...this.createSkuRow(index + 1),
      ...variant
    }));
  }

  applyQuickSkuValues(): void {
    this.skuRows = this.skuRows.map(row => ({
      ...row,
      price: this.createForm.price,
      stock: this.createForm.stock,
      weight: this.createForm.weight,
      length: this.createForm.length,
      width: this.createForm.width,
      height: this.createForm.height
    }));
  }

  setCreateTab(tab: 'basic' | 'detail' | 'sales'): void {
    this.createTab = tab;
    document.getElementById(`create-${tab}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  closeModal(): void {
    this.modalMode = null;
    this.selectedProduct = null;
    this.detailLoading = false;
    this.detailError = '';
  }

  formatNumber(value: number | null): string { return value === null ? '—' : value.toLocaleString('vi-VN'); }

  private loadProducts(): void {
    this.loading = true;
    this.loadError = '';
    this.productService.getAll(this.pageNo, this.pageSize, this.keyword).subscribe({
      next: page => {
        this.products = page.products;
        this.pageInfo = page;
        this.pageNo = page.pageNo;
        this.loading = false;
      },
      error: error => {
        console.error('Không thể tải danh sách sản phẩm.', error);
        this.loadError = 'Không thể tải danh sách sản phẩm. Vui lòng kiểm tra API hoặc tải lại trang.';
        this.loading = false;
      }
    });
  }

  private buildCreateRequest(name: string): CreateProductRequest {
    const images = this.parseUrls(this.createForm.images, 'ảnh');
    const media = this.parseUrls(this.createForm.videoUrl, 'media');
    const attributeGroups = this.productAttributes
      .map(attribute => ({
        name: attribute.name.trim(),
        values: [...new Set(attribute.values.map(value => value.trim()).filter(Boolean))]
      }))
      .filter(attribute => attribute.name || attribute.values.length);
    if (attributeGroups.some(group => !group.name || !group.values.length)) {
      throw new Error('Vui lòng nhập tên phân loại và ít nhất một tùy chọn cho mỗi phân loại.');
    }
    if (attributeGroups.length > 2) {
      throw new Error('API hiện hỗ trợ tối đa hai phân loại sản phẩm.');
    }
    const attributes = (attributeGroups[0]?.values ?? []).map(value => ({ name: value }));
    const typeProducts = (attributeGroups[1]?.values ?? []).map(value => ({ name: value }));
    const skus: ProductSku[] = this.skuRows.map(row => ({
      attribute: row.attribute.trim(),
      type_product: row.typeProduct.trim(),
      image_url: images[0]?.url ?? '',
      sku_code: row.code,
      price: Number(row.price) || 0,
      stock: Number(row.stock) || 0,
      weight_gram: Number(row.weight) || 0,
      length_cm: Number(row.length) || 0,
      width_cm: Number(row.width) || 0,
      height_cm: Number(row.height) || 0,
      status: row.active ? 'ACTIVE' : 'INACTIVE',
      attrIndex: row.attrIndex,
      typeProductIndex: row.typeProductIndex
    }));
    return {
      name,
      description: this.createForm.description.trim(),
      productPrice: String(this.createForm.price),
      productimage: images[0]?.url ?? '',
      stock: Number(this.createForm.stock) || 0,
      images,
      medias: media,
      attributes,
      attributes_name: attributeGroups[0]?.name ?? '',
      type_products: typeProducts,
      type_products_name: attributeGroups[1]?.name ?? '',
      skus,
      status: 'PENDING_APPROVAL'
    };
  }

  private buildUpdateRequest(name: string, category: string): CreateProductRequest {
    if (!this.selectedProduct) throw new Error('Không tìm thấy sản phẩm cần cập nhật.');
    const product = this.selectedProduct;
    const api = product.api;
    return {
      name,
      description: product.description,
      images: product.images,
      medias: product.medias,
      attributes: api.jsonAttributes ?? api.attributes ?? [],
      attributes_name: api.jsonAttributesName ?? api.attributes_name ?? '',
      type_products: api.typeProducts ?? api.type_products ?? [],
      type_products_name: category,
      skus: product.skus,
      status: api.status ?? 'ACTIVE'
    };
  }

  private parseUrls(value: string, label: string): ProductImage[] {
    const urls = value.split(/[\n,]/).map(url => url.trim()).filter(Boolean);
    return urls.map((url, index) => {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        throw new Error(`Đường dẫn ${label} không hợp lệ: ${url}`);
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Đường dẫn ${label} phải bắt đầu bằng http:// hoặc https://.`);
      }
      return { type: label === 'media' ? 'MEDIA' : 'IMAGE', url, sort_order: index + 1 };
    });
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (error && typeof error === 'object' && 'error' in error) {
      const body = error.error;
      if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') return body.message;
    }
    return 'Vui lòng thử lại.';
  }

  private dateValue(value: string): string {
    const [day, month, year] = value.split(' ')[0].split('/');
    return `${year}-${month}-${day}`;
  }

  private emptyCreateForm(): {
    name: string;
    description: string;
    images: string;
    videoUrl: string;
    price: number;
    stock: number;
    weight: number | null;
    length: number | null;
    width: number | null;
    height: number | null;
  } {
    return { name: '', description: '', images: '', videoUrl: '', price: 0, stock: 0, weight: null, length: null, width: null, height: null };
  }

  private createSkuRow(index: number): ProductSkuDraft {
    return {
      code: `SKU-${String(index).padStart(3, '0')}`,
      attribute: '',
      typeProduct: '',
      attrIndex: null,
      typeProductIndex: null,
      price: 0,
      stock: 0,
      weight: null,
      length: null,
      width: null,
      height: null,
      active: true
    };
  }
}
