export type CompanyRole = 'owner' | 'admin' | 'manager' | 'staff';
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
  unit: string;
  cost_price: number;
  selling_price: number;
  reorder_point: number;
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
        Insert: Omit<Product, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [];
      };
      stock_levels: {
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
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
