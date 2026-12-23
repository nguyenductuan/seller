import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Warehouse } from './warehouse.model';

const SAMPLE_WAREHOUSES: Warehouse[] = [
  { id: 'WH-001', name: 'dong da', address: 'dong da, dong da, Phường Bạch Mai, TP.Hà Nội', manager: 'test', phone: '0332343456', city: 'Hà Nội', ward: 'Phường Bạch Mai', isDefault: true },
  { id: 'WH-002', name: 'Kho A', address: 'Số nhà 15, Hoàng Hoa Thám, Phường Ba Đình, TP.Hà Nội', manager: 'Trần Văn A', phone: '0909898789', city: 'Hà Nội', ward: 'Phường Ba Đình', isDefault: false },
  { id: 'WH-003', name: 'Kho Hà Nội 1', address: 'Hà Nội, Phường Cầu Giấy, TP.Hà Nội', manager: 'Kho Cầu giấy', phone: '0386929859', city: 'Hà Nội', ward: 'Phường Cầu Giấy', isDefault: false },
  { id: 'WH-004', name: 'aaa', address: 'aaa, hoài đức, Phường Bồ Đề, TP.Hà Nội', manager: 'åsas', phone: '0386929859', city: 'Hà Nội', ward: 'Phường Bồ Đề', isDefault: false },
  { id: 'WH-005', name: 'Kho Cầu giấy', address: 'Số 125, Số 125, Phường Cầu Giấy, TP.Hà Nội', manager: 'Nguyễn Văn A', phone: '0386929859', city: 'Hà Nội', ward: 'Phường Cầu Giấy', isDefault: false },
  { id: 'WH-006', name: 'Kho 123', address: 'a, a, Phường Ba Đình, TP.Hà Nội', manager: 'Kho Hà Nội', phone: '0386929860', city: 'Hà Nội', ward: 'Phường Ba Đình', isDefault: false }
];

@Injectable({ providedIn: 'root' })
export class WarehouseService {
  private warehouses = SAMPLE_WAREHOUSES.map(warehouse => ({ ...warehouse }));

  // Replace these mock methods with HttpClient requests when the warehouse API is ready.
  getAll(): Observable<Warehouse[]> { return of(this.warehouses.map(warehouse => ({ ...warehouse }))); }
  save(warehouse: Warehouse): Observable<Warehouse[]> {
    const exists = this.warehouses.some(item => item.id === warehouse.id);
    this.warehouses = exists
      ? this.warehouses.map(item => item.id === warehouse.id ? { ...warehouse } : { ...item, isDefault: warehouse.isDefault ? false : item.isDefault })
      : [...this.warehouses.map(item => ({ ...item, isDefault: warehouse.isDefault ? false : item.isDefault })), { ...warehouse, id: `WH-${String(this.warehouses.length + 1).padStart(3, '0')}` }];
    return of(this.warehouses.map(item => ({ ...item })));
  }
  setDefault(id: string): Observable<Warehouse[]> {
    this.warehouses = this.warehouses.map(item => ({ ...item, isDefault: item.id === id }));
    return of(this.warehouses.map(item => ({ ...item })));
  }
}
