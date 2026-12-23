export type ProductStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface MockProduct {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  warehouseName: string;
  quantity: number;
  reorderPoint: number;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  status: ProductStatus;
  updatedAt: string;
}

export type TransactionKind = 'stock_in' | 'stock_out' | 'transfer' | 'adjustment';

export interface MockTransaction {
  id: string;
  reference: string;
  kind: TransactionKind;
  productName: string;
  sku: string;
  quantityDelta: number;
  warehouseName: string;
  performedBy: string;
  timestamp: string;
  notes?: string;
}

export interface MockWarehouse {
  id: string;
  name: string;
  code: string;
  city: string;
  capacityUnits: number;
  occupiedUnits: number;
  skuCount: number;
  isDefault: boolean;
}

export interface MockSupplier {
  id: string;
  name: string;
  category: string;
  contactEmail: string;
  leadTimeDays: number;
  activeOrders: number;
  rating: number;
}

export interface MockTeamMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'admin' | 'manager' | 'staff';
  warehouse: string;
  status: 'active' | 'invited';
}

export interface ChartDataPoint {
  label: string;
  stockIn: number;
  stockOut: number;
}
