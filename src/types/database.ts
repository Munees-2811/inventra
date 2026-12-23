export type CompanyRole = 'admin' | 'employee';
export type MembershipStatus = 'active' | 'invited' | 'suspended';
export type PlanTier = 'free' | 'starter' | 'growth' | 'enterprise';
export type StockMovementType = 'in' | 'out' | 'adjustment' | 'transfer';

export type Company = {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  plan_tier: PlanTier;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  default_company_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CompanyMember = {
  id: string;
  company_id: string;
  user_id: string;
  role: CompanyRole;
  status: MembershipStatus;
  created_at: string;
  updated_at: string;
};

export type CompanyMembership = CompanyMember & {
  company: Company;
};

export type Warehouse = {
  id: string;
  company_id: string;
  name: string;
  code: string;
  address: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  company_id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  category_id: string | null;
  brand_id: string | null;
  unit_id: string | null;
  unit: string;
  cost_price: number;
  selling_price: number;
  reorder_point: number;
  tax_percentage: number;
  min_stock: number;
  max_stock: number | null;
  image_url: string | null;
  archived_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type StockLevel = {
  id: string;
  company_id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number;
  updated_at: string;
};

export type StockMovement = {
  id: string;
  company_id: string;
  product_id: string;
  warehouse_id: string;
  movement_type: StockMovementType;
  quantity_delta: number;
  reference: string | null;
  notes: string | null;
  performed_by: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: Company;
        Insert: Omit<Company, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<Company, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      company_members: {
        Row: CompanyMember;
        Insert: Omit<CompanyMember, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<CompanyMember, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      warehouses: {
        Row: Warehouse;
        Insert: Omit<Warehouse, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<Warehouse, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      products: {
        Row: Product;
        Insert: Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>> & Pick<Product, 'company_id' | 'sku' | 'name'> & { id?: string };
        Update: Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      warehouse_stock: {
        Row: StockLevel;
        Insert: Omit<StockLevel, 'id' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<StockLevel, 'id' | 'updated_at'>>;
        Relationships: [];
      };
      stock_movements: {
        Row: StockMovement;
        Insert: Omit<StockMovement, 'id' | 'created_at'> & {
          id?: string;
        };
        Update: Partial<Omit<StockMovement, 'id' | 'created_at'>>;
        Relationships: [];
      };
      product_categories: { Row: { id: string; company_id: string; name: string; parent_id: string | null; created_at: string; updated_at: string }; Insert: Partial<{ id: string; parent_id: string | null }> & { company_id: string; name: string }; Update: Partial<{ name: string; parent_id: string | null }>; Relationships: [] };
      brands: { Row: { id: string; company_id: string; name: string; created_at: string; updated_at: string }; Insert: Partial<{ id: string }> & { company_id: string; name: string }; Update: Partial<{ name: string }>; Relationships: [] };
      units: { Row: { id: string; company_id: string; name: string; abbreviation: string; created_at: string; updated_at: string }; Insert: Partial<{ id: string }> & { company_id: string; name: string; abbreviation: string }; Update: Partial<{ name: string; abbreviation: string }>; Relationships: [] };
      product_barcodes: { Row: { id: string; company_id: string; product_id: string; barcode: string; created_at: string; updated_at: string }; Insert: Partial<{ id: string }> & { company_id: string; product_id: string; barcode: string }; Update: Partial<{ barcode: string }>; Relationships: [] };
      employee_warehouse_assignments: {
        Row: { id: string; company_id: string; user_id: string; warehouse_id: string; assigned_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; company_id: string; user_id: string; warehouse_id: string; assigned_by?: string | null; created_at?: string; updated_at?: string };
        Update: Partial<{ company_id: string; user_id: string; warehouse_id: string; assigned_by: string | null }>;
        Relationships: [];
      };
      audit_logs: {
        Row: { id: string; company_id: string; actor_id: string | null; action: string; table_name: string; record_id: string | null; old_data: unknown; new_data: unknown; created_at: string };
        Insert: { id?: string; company_id: string; actor_id?: string | null; action: string; table_name: string; record_id?: string | null; old_data?: unknown; new_data?: unknown; created_at?: string };
        Update: Partial<{ action: string; old_data: unknown; new_data: unknown }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_company_with_owner: {
        Args: {
          p_name: string;
          p_slug: string;
          p_currency?: string;
          p_timezone?: string;
        };
        Returns: Company;
      };
      update_own_profile: {
        Args: { p_full_name: string; p_avatar_url?: string | null };
        Returns: Profile;
      };
      apply_stock_movement: { Args: { p_company_id: string; p_product_id: string; p_warehouse_id: string; p_quantity_delta: number; p_movement_type: 'in' | 'out' | 'adjustment'; p_reference?: string | null; p_notes?: string | null }; Returns: StockMovement };
      transfer_stock: { Args: { p_company_id: string; p_product_id: string; p_from_warehouse_id: string; p_to_warehouse_id: string; p_quantity: number; p_notes?: string | null }; Returns: string };
      generate_product_barcode: { Args: { p_company_id: string; p_product_id: string }; Returns: string };
      delete_product_safely: { Args: { p_company_id: string; p_product_id: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
