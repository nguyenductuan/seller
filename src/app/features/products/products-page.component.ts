import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { CreateProductRequest, Product, ProductImage, ProductPage, ProductStatus } from './product.model';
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
  pageSize = 20;
  readonly pageSizeOptions = [10, 20, 50];
  pageInfo: ProductPage = { products: [], pageNo: 0, pageSize: 20, totalCount: 0, totalPage: 0 };
  modalMode: 'add' | 'view' | 'edit' | null = null;
  selectedProduct: Product | null = null;
  createTab: 'basic' | 'detail' | 'sales' = 'basic';
  createForm = this.emptyCreateForm();
  productAttributes: ProductAttributeDraft[] = [];
  skuRows: ProductSkuDraft[] = [this.createSkuRow(1)];
  feedback = '';
  skuProductIdLoading = false;
  skuProductIdError = '';
  private skuProductId: number | null = null;
  private skuProductIdRequestId = 0;
  private initialFormSnapshot = '';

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

  get pageNumbers(): number[] {
    const totalPages = Math.max(1, this.pageInfo.totalPage);
    const start = Math.max(0, Math.min(this.pageNo - 2, totalPages - 5));
    return Array.from({ length: Math.min(5, totalPages - start) }, (_, index) => start + index);
  }

  get displayedRangeStart(): number {
    return this.filteredProducts.length ? this.pageNo * this.pageSize + 1 : 0;
  }

  get displayedRangeEnd(): number {
    return Math.min(this.pageNo * this.pageSize + this.filteredProducts.length, this.pageInfo.totalCount);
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

  changePageSize(pageSize: number): void {
    if (!this.pageSizeOptions.includes(pageSize) || pageSize === this.pageSize) return;
    this.pageSize = pageSize;
    this.pageNo = 0;
    this.loadProducts();
  }

  openAdd(): void {
    this.selectedProduct = null;
    this.skuProductId = null;
    this.skuProductIdError = '';
    this.createForm = this.emptyCreateForm();
    this.productAttributes = [];
    this.skuRows = [this.createSkuRow(1)];
    this.createTab = 'basic';
    this.modalMode = 'add';
    this.captureFormSnapshot();
    this.loadNextProductId();
  }

  openProduct(product: Product, mode: 'view' | 'edit'): void {
    this.selectedProduct = product;
    this.skuProductId = Number.isSafeInteger(Number(product.id)) ? Number(product.id) : null;
    this.modalMode = mode;
    if (mode === 'edit' || mode === 'view') {
      this.createForm = this.emptyCreateForm();
      this.productAttributes = [];
      this.skuRows = [this.createSkuRow(1)];
      this.createTab = 'basic';
      this.captureFormSnapshot();
    }
    this.detailLoading = true;
    this.detailError = '';
    this.productService.getById(product.id).subscribe({
      next: detail => {
        if (this.modalMode !== mode || this.selectedProduct?.id !== product.id) return;
        this.selectedProduct = detail;
        this.populateEditForm(detail);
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
    const name = this.createForm.name.trim();
    if (!mode || mode === 'view' || !name || this.saving || this.skuProductIdLoading || this.skuProductIdError) return;
    if (mode === 'add' && this.skuProductId === null) {
      this.feedback = 'Chưa xác định được ID sản phẩm để tạo mã SKU.';
      return;
    }

    let request$: Observable<void>;
    try {
      if (mode === 'add') {
        request$ = this.productService.create(this.buildCreateRequest(name));
      } else {
        const productId = this.selectedProduct?.id;
        if (!productId) {
          this.feedback = 'Không tìm thấy sản phẩm cần cập nhật.';
          return;
        }
        request$ = this.productService.update(productId, this.buildUpdateRequest(name));
      }
    } catch (error) {
      this.feedback = this.errorMessage(error);
      return;
    }

    this.saving = true;
    this.feedback = '';
    request$.subscribe({
      next: () => {
        this.saving = false;
        this.feedback = mode === 'add' ? 'Thêm sản phẩm thành công' : 'Cập nhật sản phẩm thành công';
        window.setTimeout(() => {
          this.feedback = '';
        }, 3500);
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
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}" không?`)) return;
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
    this.skuRows = variants.map((variant, index) => {
      const current = this.skuRows.find(row =>
        row.attribute === variant.attribute && row.typeProduct === variant.typeProduct
      );
      return {
        ...this.createSkuRow(index + 1),
        ...current,
        ...variant,
        code: this.modalMode === 'add' || !current?.code
          ? this.createSkuCode(index + 1)
          : current.code
      };
    });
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
    this.skuProductIdRequestId += 1;
    this.skuProductIdLoading = false;
    this.skuProductIdError = '';
    this.skuProductId = null;
    this.modalMode = null;
    this.selectedProduct = null;
    this.detailLoading = false;
    this.detailError = '';
  }

  cancelModal(): void {
    if ((this.modalMode === 'add' || this.modalMode === 'edit') &&
      this.hasUnsavedChanges() &&
      !window.confirm('Bạn có thay đổi chưa lưu. Bạn có chắc muốn hủy không?')) return;
    this.closeModal();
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

  loadNextProductId(): void {
    const requestId = ++this.skuProductIdRequestId;
    this.skuProductIdLoading = true;
    this.skuProductIdError = '';
    this.productService.getAllPages().subscribe({
      next: products => {
        if (requestId !== this.skuProductIdRequestId || this.modalMode !== 'add') return;
        const maxId = products.reduce((max, product) => {
          const id = Number(product.id);
          return Number.isSafeInteger(id) && id > max ? id : max;
        }, 0);
        this.skuProductId = maxId + 1;
        this.skuRows = this.skuRows.map((row, index) => ({
          ...row,
          code: this.createSkuCode(index + 1)
        }));
        this.skuProductIdLoading = false;
      },
      error: error => {
        if (requestId !== this.skuProductIdRequestId || this.modalMode !== 'add') return;
        console.error('Không thể xác định ID tiếp theo cho sản phẩm.', error);
        this.skuProductIdError = 'Không thể xác định ID sản phẩm để tạo mã SKU. Vui lòng thử lại.';
        this.skuProductIdLoading = false;
      }
    });
  }

  private createSkuCode(index: number): string {
    return this.skuProductId === null
      ? ''
      : `SKU_${this.skuProductId}_${String(index).padStart(3, '0')}`;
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
    if (this.skuRows.some(row => !row.code.trim())) {
      throw new Error('Vui lòng nhập mã SKU cho tất cả phân loại.');
    }
    const attributes = (attributeGroups[0]?.values ?? []).map(value => ({ name: value }));
    const typeProducts = (attributeGroups[1]?.values ?? []).map(value => ({ name: value }));
    const skus = this.skuRows.map(row => ({
      attribute: row.attribute.trim(),
      typeProduct: row.typeProduct.trim(),
      imageUrl: images[0]?.url ?? '',
      skuCode: row.code.trim(),
      price: Number(row.price) || 0,
      stock: Number(row.stock) || 0,
      weightGram: String(row.weight ?? ''),
      lengthCm: String(row.length ?? ''),
      widthCm: String(row.width ?? ''),
      heightCm: String(row.height ?? ''),
      status: row.active ? 'ACTIVE' : 'INACTIVE',
      attrIndex: row.attrIndex !== null ? String(row.attrIndex) : '',
      typeProductIndex: row.typeProductIndex ?? 0
    }));
    return {
      name,
      description: this.createForm.description.trim(),
      stock: Number(this.createForm.stock) || 0,
      images,
      medias: media,
      attributes,
      attributesName: attributeGroups[0]?.name ?? '',
      typeProducts,
      typeProductsName: attributeGroups[1]?.name ?? '',
      skus,
      status: 'PENDING'
    };
  }

  private populateEditForm(product: Product): void {
    const api = product.api;
    const attributeValues = api.jsonAttributes ?? api.attributes ?? [];
    const typeProductValues = api.typeProducts ?? api.type_products ?? [];
    const skuAttributes = [...new Set(product.skus.map(sku => sku.attribute).filter(Boolean))];
    const skuTypeProducts = [...new Set(product.skus.map(sku => sku.typeProduct ?? sku.type_product).filter(Boolean))];
    const attributes = attributeValues.map(item => item.name).filter(Boolean);
    const typeProducts = typeProductValues.map(item => item.name).filter(Boolean);
    const firstSku = product.skus[0];
    const toNumber = (value: string | number | undefined): number | null => {
      if (value === undefined || value === '') return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    };

    this.createForm = {
      ...this.emptyCreateForm(),
      name: product.name,
      description: product.description,
      images: product.images.map(image => image.url).join('\n'),
      videoUrl: product.medias.map(media => media.url).join('\n'),
      stock: product.stock,
      price: firstSku?.price ?? 0,
      weight: toNumber(firstSku?.weightGram ?? firstSku?.weight_gram),
      length: toNumber(firstSku?.lengthCm ?? firstSku?.length_cm),
      width: toNumber(firstSku?.widthCm ?? firstSku?.width_cm),
      height: toNumber(firstSku?.heightCm ?? firstSku?.height_cm)
    };
    this.productAttributes = [];
    if (attributes.length || skuAttributes.length) {
      this.productAttributes.push({
        name: api.jsonAttributesName ?? api.attributesName ?? api.attributes_name ?? '',
        values: attributes.length ? attributes : skuAttributes
      });
    }
    if (typeProducts.length || skuTypeProducts.length) {
      this.productAttributes.push({
        name: api.typeProductsName ?? api.type_products_name ?? '',
        values: typeProducts.length ? typeProducts : skuTypeProducts
      });
    }
    this.skuRows = product.skus.length
      ? product.skus.map((sku, index) => ({
        ...this.createSkuRow(index + 1),
        code: sku.skuCode ?? sku.sku_code ?? '',
        attribute: sku.attribute,
        typeProduct: sku.typeProduct ?? sku.type_product,
        attrIndex: sku.attrIndex === undefined ? null : Number(sku.attrIndex),
        typeProductIndex: sku.typeProductIndex ?? null,
        price: sku.price,
        stock: sku.stock,
        weight: toNumber(sku.weightGram ?? sku.weight_gram),
        length: toNumber(sku.lengthCm ?? sku.length_cm),
        width: toNumber(sku.widthCm ?? sku.width_cm),
        height: toNumber(sku.heightCm ?? sku.height_cm),
        active: sku.status.trim().toLocaleUpperCase('en') === 'ACTIVE'
      }))
      : [this.createSkuRow(1)];
    this.createTab = 'basic';
    this.captureFormSnapshot();
  }

  private captureFormSnapshot(): void {
    this.initialFormSnapshot = this.currentFormSnapshot();
  }

  private hasUnsavedChanges(): boolean {
    return this.currentFormSnapshot() !== this.initialFormSnapshot;
  }

  private currentFormSnapshot(): string {
    return JSON.stringify({
      form: this.createForm,
      attributes: this.productAttributes,
      skus: this.skuRows.map(({ code, ...sku }) => sku)
    });
  }

  private buildUpdateRequest(name: string): CreateProductRequest {
    if (!this.selectedProduct) throw new Error('Không tìm thấy sản phẩm cần cập nhật.');
    const request = this.buildCreateRequest(name);
    const api = this.selectedProduct.api;
    return {
      ...request,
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
      code: this.createSkuCode(index),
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
