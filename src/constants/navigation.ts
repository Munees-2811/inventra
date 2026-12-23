import type { Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  Package,
  QrCode,
  Receipt,
  ScanBarcode,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  Truck,
  User,
  UserCheck,
  UserPlus,
  Users,
  Warehouse,
} from 'lucide-react-native';

import type { CompanyRole } from '@/types';

export interface NavSubItem {
  id: string;
  label: string;
  route: Href;
  icon: LucideIcon;
  badgeKey?: 'notifications';
}

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  route?: Href;
  action?: 'logout';
  badgeKey?: 'notifications';
  children?: NavSubItem[];
}

export const ADMIN_SIDEBAR_ITEMS: NavItem[] = [
  {
    id: 'admin-dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    route: '/(tabs)',
  },
  {
    id: 'admin-products',
    label: 'Product Management',
    icon: Package,
    children: [
      { id: 'admin-products-list', label: 'Products', route: '/(tabs)/products', icon: Package },
      { id: 'admin-categories', label: 'Categories', route: '/(tabs)/products', icon: Tag },
      { id: 'admin-brands', label: 'Brands', route: '/(tabs)/products', icon: Boxes },
      { id: 'admin-units', label: 'Units', route: '/(tabs)/products', icon: SlidersHorizontal },
    ],
  },
  {
    id: 'admin-barcodes',
    label: 'Barcode Management',
    icon: ScanBarcode,
    children: [
      { id: 'admin-scan-barcode', label: 'Scan Barcode', route: '/(tabs)/scan', icon: ScanBarcode },
      { id: 'admin-gen-barcode', label: 'Generate Barcode', route: '/(tabs)/products', icon: QrCode },
      { id: 'admin-qr-codes', label: 'QR Codes', route: '/(tabs)/scan', icon: QrCode },
    ],
  },
  {
    id: 'admin-warehouses',
    label: 'Warehouse Management',
    icon: Warehouse,
    children: [
      { id: 'admin-wh-list', label: 'Warehouses', route: '/modules/warehouses', icon: Warehouse },
      { id: 'admin-wh-transfers', label: 'Stock Transfers', route: '/(tabs)/scan', icon: ArrowLeftRight },
      { id: 'admin-wh-stock', label: 'Warehouse Stock', route: '/(tabs)/products', icon: Boxes },
    ],
  },
  {
    id: 'admin-stock',
    label: 'Stock Management',
    icon: Boxes,
    children: [
      { id: 'admin-stock-in', label: 'Stock In', route: '/(tabs)/scan', icon: ArrowDownToLine },
      { id: 'admin-stock-out', label: 'Stock Out', route: '/(tabs)/scan', icon: ArrowUpFromLine },
      { id: 'admin-stock-adjust', label: 'Stock Adjustments', route: '/(tabs)/scan', icon: SlidersHorizontal },
      { id: 'admin-stock-history', label: 'Stock History', route: '/(tabs)/transactions', icon: History },
    ],
  },
  {
    id: 'admin-purchases',
    label: 'Purchase Management',
    icon: ShoppingCart,
    children: [
      { id: 'admin-po', label: 'Purchase Orders', route: '/modules/suppliers', icon: ClipboardList },
      { id: 'admin-po-history', label: 'Purchase History', route: '/(tabs)/transactions', icon: History },
    ],
  },
  {
    id: 'admin-sales',
    label: 'Sales Management',
    icon: Receipt,
    children: [
      { id: 'admin-so', label: 'Sales Orders', route: '/(tabs)/transactions', icon: FileText },
      { id: 'admin-invoices', label: 'Invoices', route: '/(tabs)/transactions', icon: Receipt },
      { id: 'admin-payments', label: 'Payments', route: '/(tabs)/transactions', icon: CreditCard },
    ],
  },
  {
    id: 'admin-suppliers',
    label: 'Supplier Management',
    icon: Truck,
    route: '/modules/suppliers',
  },
  {
    id: 'admin-customers',
    label: 'Customer Management',
    icon: Building2,
    route: '/(tabs)/transactions',
  },
  {
    id: 'admin-employees',
    label: 'Employee Management',
    icon: Users,
    children: [
      { id: 'admin-emp-add', label: 'Add Employee', route: '/modules/team', icon: UserPlus },
      { id: 'admin-emp-list', label: 'Employee List', route: '/modules/team', icon: Users },
      { id: 'admin-emp-assign', label: 'Assign Warehouse', route: '/modules/team', icon: UserCheck },
      { id: 'admin-emp-activity', label: 'Employee Activity', route: '/modules/activity', icon: Activity },
    ],
  },
  {
    id: 'admin-ai',
    label: 'AI Inventory',
    icon: Sparkles,
    children: [
      { id: 'admin-ai-demand', label: 'Demand Forecasting', route: '/modules/alerts', icon: TrendingUp },
      { id: 'admin-ai-predict', label: 'Stock Predictions', route: '/modules/alerts', icon: Sparkles },
      { id: 'admin-ai-reorder', label: 'Reorder Suggestions', route: '/modules/alerts', icon: AlertTriangle },
      { id: 'admin-ai-overstock', label: 'Overstock Detection', route: '/(tabs)/products', icon: Boxes },
    ],
  },
  {
    id: 'admin-reports',
    label: 'Reports & Analytics',
    icon: BarChart3,
    route: '/(tabs)',
  },
  {
    id: 'admin-notifications',
    label: 'Notifications',
    icon: Bell,
    route: '/modules/alerts',
    badgeKey: 'notifications',
  },
  {
    id: 'admin-activity-logs',
    label: 'Activity Logs',
    icon: Activity,
    route: '/modules/activity',
  },
  {
    id: 'admin-settings',
    label: 'Settings',
    icon: Settings,
    route: '/(tabs)/profile',
  },
  {
    id: 'admin-profile',
    label: 'Profile',
    icon: User,
    route: '/(tabs)/profile',
  },
  {
    id: 'admin-logout',
    label: 'Logout',
    icon: ArrowUpFromLine,
    action: 'logout',
  },
];

export const EMPLOYEE_SIDEBAR_ITEMS: NavItem[] = [
  {
    id: 'emp-dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    route: '/(tabs)',
  },
  {
    id: 'emp-products',
    label: 'Products',
    icon: Package,
    children: [
      { id: 'emp-view-products', label: 'View Products', route: '/(tabs)/products', icon: Package },
      { id: 'emp-search-products', label: 'Search Products', route: '/(tabs)/products', icon: Search },
    ],
  },
  {
    id: 'emp-scanner',
    label: 'Barcode Scanner',
    icon: ScanBarcode,
    route: '/(tabs)/scan',
  },
  {
    id: 'emp-warehouse',
    label: 'My Warehouse',
    icon: Warehouse,
    route: '/employee',
  },
  {
    id: 'emp-stock-in',
    label: 'Stock In',
    icon: ArrowDownToLine,
    route: '/(tabs)/scan',
  },
  {
    id: 'emp-stock-out',
    label: 'Stock Out',
    icon: ArrowUpFromLine,
    route: '/(tabs)/scan',
  },
  {
    id: 'emp-transactions',
    label: 'My Transactions',
    icon: History,
    route: '/(tabs)/transactions',
  },
  {
    id: 'emp-notifications',
    label: 'Notifications',
    icon: Bell,
    route: '/modules/alerts',
    badgeKey: 'notifications',
  },
  {
    id: 'emp-activity',
    label: 'My Activity',
    icon: Activity,
    route: '/(tabs)/transactions',
  },
  {
    id: 'emp-profile',
    label: 'My Profile',
    icon: User,
    route: '/(tabs)/profile',
  },
  {
    id: 'emp-logout',
    label: 'Logout',
    icon: ArrowUpFromLine,
    action: 'logout',
  },
];

export const SETUP_SIDEBAR_ITEMS: NavItem[] = [
  {
    id: 'setup-dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    route: '/(tabs)',
  },
  {
    id: 'setup-workspace',
    label: 'Set Up Company Workspace',
    icon: Building2,
    route: '/(tabs)/profile',
  },
  {
    id: 'setup-profile',
    label: 'My Profile & Settings',
    icon: User,
    route: '/(tabs)/profile',
  },
  {
    id: 'setup-logout',
    label: 'Logout',
    icon: ArrowUpFromLine,
    action: 'logout',
  },
];

export function getSidebarItemsForRole(role: CompanyRole | null): NavItem[] {
  if (role === 'admin') {
    return ADMIN_SIDEBAR_ITEMS;
  }
  if (role === 'employee') {
    return EMPLOYEE_SIDEBAR_ITEMS;
  }
  return SETUP_SIDEBAR_ITEMS;
}
