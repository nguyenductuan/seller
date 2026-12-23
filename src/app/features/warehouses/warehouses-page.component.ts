import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Warehouse } from './warehouse.model';
import { WarehouseService } from './warehouse.service';

@Component({
  selector: 'app-warehouses-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './warehouses-page.component.html'
})
export class WarehousesPageComponent implements OnInit {
  warehouses: Warehouse[] = [];
  city = '';
  ward = '';
  phone = '';
  manager = '';
  modalOpen = false;
  editingId: string | null = null;
  draft: Warehouse = this.emptyWarehouse();

  constructor(private readonly warehouseService: WarehouseService) {}

  ngOnInit(): void { this.warehouseService.getAll().subscribe(items => this.warehouses = items); }

  get filteredWarehouses(): Warehouse[] {
    const managerQuery = this.manager.trim().toLocaleLowerCase('vi');
    return this.warehouses.filter(item =>
      (!this.city || item.city === this.city) && (!this.ward || item.ward === this.ward) &&
      (!this.phone || item.phone.includes(this.phone)) &&
      (!managerQuery || item.manager.toLocaleLowerCase('vi').includes(managerQuery))
    );
  }

  get cities(): string[] { return [...new Set(this.warehouses.map(item => item.city))]; }
  get wards(): string[] { return [...new Set(this.warehouses.filter(item => !this.city || item.city === this.city).map(item => item.ward))]; }

  resetFilters(): void { this.city = ''; this.ward = ''; this.phone = ''; this.manager = ''; }
  open(warehouse?: Warehouse): void { this.editingId = warehouse?.id ?? null; this.draft = warehouse ? { ...warehouse } : this.emptyWarehouse(); this.modalOpen = true; }
  close(): void { this.modalOpen = false; this.editingId = null; }

  save(): void {
    if (!this.draft.name.trim() || !this.draft.manager.trim() || !this.draft.phone.trim() || !this.draft.address.trim()) return;
    const value = { ...this.draft, id: this.editingId ?? '' };
    this.warehouseService.save(value).subscribe(items => this.warehouses = items);
    this.close();
  }

  setDefault(warehouse: Warehouse): void {
    this.warehouseService.setDefault(warehouse.id).subscribe(items => this.warehouses = items);
  }

  private emptyWarehouse(): Warehouse { return { id: '', name: '', address: '', manager: '', phone: '', city: '', ward: '', isDefault: false }; }
}
