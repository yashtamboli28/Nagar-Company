import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, extractErrorMessage, type PublicConfig } from '../lib/api';
import { useStore } from '../context/StoreContext';
import {
  formatDate,
  formatDateTime,
  formatINR,
  type AdminDashboardData,
  type BusinessSettings,
  type Category,
  type ContactEnquiry,
  type InventoryTransaction,
  type Order,
  type Product,
  type Profile,
  type NotificationLog,
} from '../shared/types';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'customers'
  | 'inventory'
  | 'alerts'
  | 'settings';

export function AdminPage() {
  const { adminUser, loginAdmin, logoutAdmin, refreshCatalogMeta, notify } = useStore();
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [configuredEmail, setConfiguredEmail] = useState('');

  // Login / Setup forms
  const [authName, setAuthName] = useState('Company Owner');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard data
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<
    Array<Profile & { total_orders: number; total_purchases: number; orders: Order[] }>
  >([]);
  const [invTx, setInvTx] = useState<InventoryTransaction[]>([]);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [settings, setSettings] = useState<PublicConfig | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<Partial<BusinessSettings>>({});

  // Category modal / quick add
  const [catForm, setCatForm] = useState({ name: '', description: '', image_url: '/assets/brand/rim-truck.png', sort_order: '7' });
  // Inventory adjustment
  const [adjForm, setAdjForm] = useState({ product_id: '', delta: '10', reason: 'Factory batch restock' });

  useEffect(() => {
    api
      .getAdminStatus()
      .then((s) => {
        setNeedsSetup(s.needs_setup);
        if (s.configured_email) {
          setConfiguredEmail(s.configured_email);
          setAuthEmail(s.configured_email);
        }
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  const loadAll = useCallback(async () => {
    if (!adminUser) return;
    try {
      const [d, o, p, c, cust, inv, enq, ntf, st] = await Promise.all([
        api.adminDashboard(),
        api.adminOrders(),
        api.adminProducts(),
        api.adminCategories(),
        api.adminCustomers(),
        api.adminInventory(),
        api.adminEnquiries(),
        api.adminNotifications(),
        api.adminGetSettings(),
      ]);
      setDashboard(d);
      setOrders(o);
      setProducts(p);
      setCategories(c);
      setCustomers(cust);
      setInvTx(inv.transactions);
      setEnquiries(enq);
      setNotifications(ntf);
      setSettings(st);
      setSettingsDraft(st);
      if (p.length && !adjForm.product_id) {
        setAdjForm((prev) => ({ ...prev, product_id: p[0].id }));
      }
      await refreshCatalogMeta();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  }, [adminUser, adjForm.product_id, notify, refreshCatalogMeta]);

  useEffect(() => {
    void loadAll();
  }, [adminUser]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (needsSetup) {
        const res = await api.bootstrapAdmin({
          full_name: authName,
          email: authEmail,
          password: authPassword,
        });
        setNeedsSetup(false);
        loginAdmin(res.token, res.admin);
        notify('Owner admin account created and locked securely.', 'success');
      } else {
        const res = await api.adminLogin({ email: authEmail, password: authPassword });
        loginAdmin(res.token, res.admin);
        notify('Signed in to Owner Admin Dashboard.', 'success');
      }
    } catch (err) {
      setAuthError(extractErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center text-sm text-[#12345A]">
        Loading admin portal...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-[#BFC8D2]/70 rounded-lg p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/assets/brand/nagar-logo.png"
              alt="NAGAR & COMPANY"
              className="h-11 w-auto mx-auto object-contain"
            />
            <h1 className="font-display text-3xl font-bold text-[#12345A]">
              {needsSetup ? 'Set Up Owner Admin Account' : 'Owner Admin Sign In'}
            </h1>
            <p className="text-xs text-[#202938]/70 leading-relaxed">
              {needsSetup
                ? 'First-run setup: create the single authorized company owner account. Once claimed, public setup locks permanently.'
                : 'Authorized access only. Manage orders, payments, inventory, products, and company settings.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-[#E53935]/40 text-xs text-[#E53935] rounded-md">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {needsSetup && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Owner Full Name *</label>
                <input
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#12345A]">Admin Email *</label>
              <input
                required
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder={configuredEmail || 'owner@nagarcompany.in'}
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#12345A]">Password *</label>
              <input
                required
                minLength={8}
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              {authBusy ? 'Verifying...' : needsSetup ? 'Claim Owner Admin Access' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="text-center text-xs">
            <Link to="/" className="text-[#2878B9] hover:underline">
              &larr; Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'alerts', label: `Enquiries (${enquiries.filter((e) => e.status === 'New').length})`, icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateCategory({
        name: catForm.name,
        description: catForm.description,
        image_url: catForm.image_url,
        sort_order: Number(catForm.sort_order) || 10,
        is_active: true,
      });
      setCatForm({ name: '', description: '', image_url: '/assets/brand/rim-truck.png', sort_order: String(categories.length + 1) });
      await loadAll();
      notify('Category created.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    try {
      await api.adminUpdateCategory(cat.id, { is_active: !cat.is_active });
      await loadAll();
      notify(`${cat.name} ${cat.is_active ? 'deactivated' : 'activated'}.`, 'info');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAdjustStock = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminAdjustStock({
        product_id: adjForm.product_id,
        delta: Number(adjForm.delta),
        reason: adjForm.reason,
      });
      await loadAll();
      notify('Inventory updated.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.adminUpdateSettings(settingsDraft);
      setSettings(updated);
      setSettingsDraft(updated);
      await refreshCatalogMeta();
      notify('Business settings saved.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0B2240] text-white flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-white/10 space-y-3">
          <Link to="/" className="block bg-white rounded p-2">
            <img src="/assets/brand/nagar-logo.png" alt="NAGAR & COMPANY" className="h-9 w-auto object-contain" />
          </Link>
          <div className="text-xs text-[#BFC8D2]">
            <p className="font-semibold text-white">{adminUser.full_name}</p>
            <p className="truncate">{adminUser.email}</p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'bg-[#2878B9] text-white' : 'text-[#BFC8D2] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 flex lg:flex-col gap-2">
          <Link
            to="/"
            className="text-center py-2 px-3 text-xs font-medium text-[#BFC8D2] hover:text-white border border-white/20 rounded-md"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={logoutAdmin}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-[#E53935] hover:bg-red-700 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        {tab === 'overview' && dashboard && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A]">
                  Owner Dashboard Overview
                </h1>
                <p className="text-xs text-[#202938]/70">Live metrics computed directly from orders, products, and customer records.</p>
              </div>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="px-4 py-2 text-xs font-semibold text-[#12345A] bg-white border border-[#BFC8D2] rounded-md hover:bg-[#F4F6F8] cursor-pointer"
              >
                Refresh Data
              </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
              {[
                { label: 'Total Revenue', val: formatINR(dashboard.metrics.total_revenue), accent: 'text-[#12345A]' },
                { label: 'Total Orders', val: String(dashboard.metrics.total_orders), accent: 'text-[#12345A]' },
                { label: 'Pending Orders', val: String(dashboard.metrics.pending_orders), accent: 'text-amber-700' },
                { label: 'Pending Payments', val: String(dashboard.metrics.pending_payments), accent: 'text-[#E53935]' },
                { label: 'Low Stock SKUs', val: String(dashboard.metrics.low_stock_products), accent: dashboard.metrics.low_stock_products > 0 ? 'text-[#E53935]' : 'text-emerald-700' },
                { label: 'Completed Orders', val: String(dashboard.metrics.completed_orders), accent: 'text-emerald-700' },
                { label: 'Cancelled Orders', val: String(dashboard.metrics.cancelled_orders), accent: 'text-[#202938]' },
                { label: 'Active Products', val: String(dashboard.metrics.total_products), accent: 'text-[#2878B9]' },
                { label: 'Customers', val: String(dashboard.metrics.total_customers), accent: 'text-[#2878B9]' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#BFC8D2]/70 rounded-lg p-4">
                  <p className="text-xs text-[#202938]/65">{kpi.label}</p>
                  <p className={`font-mono-num text-xl font-bold mt-1 ${kpi.accent}`}>{kpi.val}</p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5">
                <h2 className="font-display text-xl font-bold text-[#12345A] mb-4 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#2878B9]" />
                  Monthly Revenue (INR)
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.monthly_revenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatINR(Number(val))} />
                      <Bar dataKey="revenue" fill="#12345A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5">
                <h2 className="font-display text-xl font-bold text-[#12345A] mb-4">
                  Orders Over Time
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboard.monthly_revenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="orders" stroke="#E53935" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Category Sales & Best Sellers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#12345A]">Best-Selling Wheel Rims</h2>
                <div className="divide-y divide-[#BFC8D2]/40 text-xs sm:text-sm">
                  {dashboard.best_selling.map((item) => (
                    <div key={item.sku} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#12345A] truncate">{item.name}</p>
                        <p className="text-[11px] font-mono-num text-[#202938]/60">{item.sku} &middot; {item.units} units</p>
                      </div>
                      <span className="font-mono-num font-semibold text-[#12345A] shrink-0">
                        {formatINR(item.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#12345A]">Category-Wise Sales</h2>
                <div className="divide-y divide-[#BFC8D2]/40 text-xs sm:text-sm">
                  {dashboard.category_sales.map((c) => (
                    <div key={c.category} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="font-medium text-[#12345A]">{c.category}</span>
                      <span className="font-mono-num text-[#202938]/75">
                        {c.units} units &middot; <strong className="text-[#12345A]">{formatINR(c.revenue)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <AdminOrdersTab orders={orders} settings={settings} onRefresh={loadAll} notify={notify} />
        )}

        {tab === 'products' && (
          <AdminProductsTab products={products} categories={categories} onRefresh={loadAll} notify={notify} />
        )}

        {tab === 'categories' && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Category Management</h2>
            <p className="text-xs text-[#202938]/70">
              Note: Passenger-car and SUV rim categories are blocked by policy to preserve NAGAR &amp; COMPANY&apos;s commercial/agricultural/industrial focus.
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                {categories.map((cat) => (
                  <div key={cat.id} className="bg-white border border-[#BFC8D2]/70 rounded-lg p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 bg-[#F4F6F8] rounded p-1 shrink-0">
                        <img src={cat.image_url} alt={cat.name} className="w-full h-full object-contain mix-blend-multiply" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#12345A] text-sm truncate">{cat.name}</p>
                        <p className="text-xs text-[#202938]/65">
                          Order {cat.sort_order} &middot; {cat.product_count ?? 0} product(s) &middot;{' '}
                          <span className={cat.is_active ? 'text-emerald-700 font-semibold' : 'text-[#E53935] font-semibold'}>
                            {cat.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleCategory(cat)}
                      className="px-3 py-1.5 text-xs font-semibold border border-[#12345A]/30 rounded hover:bg-[#F4F6F8] cursor-pointer shrink-0"
                    >
                      {cat.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCategory} className="lg:col-span-5 bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-4 h-fit">
                <h3 className="font-display text-xl font-bold text-[#12345A]">Add Approved Category</h3>
                <input
                  required
                  placeholder="Category Name"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Category description"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={catForm.image_url}
                    onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                    className="border border-[#BFC8D2] rounded px-3 py-2 text-xs bg-white"
                  >
                    <option value="/assets/brand/rim-truck.png">Truck Rim Graphic</option>
                    <option value="/assets/brand/rim-bus.png">Bus Rim Graphic</option>
                    <option value="/assets/brand/rim-lcv.png">LCV Rim Graphic</option>
                    <option value="/assets/brand/rim-agri.png">Agri Rim Graphic</option>
                    <option value="/assets/brand/rim-industrial.png">Industrial Rim Graphic</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={catForm.sort_order}
                    onChange={(e) => setCatForm({ ...catForm, sort_order: e.target.value })}
                    placeholder="Sort Order"
                    className="border border-[#BFC8D2] rounded px-3 py-2 text-xs font-mono-num"
                  />
                </div>
                <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded cursor-pointer">
                  Create Category
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Customer Directory</h2>
            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg overflow-x-auto">
              <table className="w-full text-xs sm:text-sm min-w-[680px]">
                <thead className="bg-[#F4F6F8] text-[#12345A] border-b border-[#BFC8D2]/70">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Name</th>
                    <th className="text-left px-4 py-3 font-semibold">Email</th>
                    <th className="text-left px-4 py-3 font-semibold">Phone</th>
                    <th className="text-left px-4 py-3 font-semibold">Registered</th>
                    <th className="text-right px-4 py-3 font-semibold">Orders</th>
                    <th className="text-right px-4 py-3 font-semibold">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BFC8D2]/40">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F4F6F8]/40">
                      <td className="px-4 py-3 font-semibold text-[#12345A]">{c.full_name}</td>
                      <td className="px-4 py-3 text-xs">{c.email}</td>
                      <td className="px-4 py-3 font-mono-num text-xs">{c.phone}</td>
                      <td className="px-4 py-3 text-xs text-[#202938]/70">{formatDate(c.created_at)}</td>
                      <td className="px-4 py-3 text-right font-mono-num">{c.total_orders}</td>
                      <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#12345A]">
                        {formatINR(c.total_purchases)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'inventory' && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Inventory Management</h2>
            <form onSubmit={handleAdjustStock} className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Product</label>
                <select
                  value={adjForm.product_id}
                  onChange={(e) => setAdjForm({ ...adjForm, product_id: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-xs bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} (Stock: {p.stock_quantity})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Quantity Delta (+/-)</label>
                <input
                  required
                  type="number"
                  value={adjForm.delta}
                  onChange={(e) => setAdjForm({ ...adjForm, delta: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-xs font-mono-num"
                />
              </div>
              <button type="submit" className="py-2 px-4 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded cursor-pointer">
                Apply Adjustment
              </button>
              <div className="md:col-span-4 space-y-1">
                <input
                  required
                  value={adjForm.reason}
                  onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
                  placeholder="Reason (e.g. Production batch received / Damaged unit write-off)"
                  className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-xs"
                />
              </div>
            </form>

            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-xl font-bold text-[#12345A]">Recent Stock Audit Log</h3>
              {invTx.length === 0 ? (
                <p className="text-xs text-[#202938]/65">No stock adjustment transactions recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#BFC8D2]/40 text-xs">
                  {invTx.map((t) => (
                    <div key={t.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                      <div>
                        <strong className="text-[#12345A] font-mono-num">{t.sku}</strong> &middot; {t.reason}
                      </div>
                      <div className="font-mono-num">
                        <span className={t.delta >= 0 ? 'text-emerald-700 font-semibold' : 'text-[#E53935] font-semibold'}>
                          {t.delta >= 0 ? `+${t.delta}` : t.delta}
                        </span>{' '}
                        ({t.previous_stock} &rarr; {t.new_stock}) &middot; {formatDateTime(t.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'alerts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#12345A]">Contact Enquiries</h2>
              {enquiries.length === 0 ? (
                <p className="text-xs text-[#202938]/65">No contact form submissions yet.</p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((e) => (
                    <div key={e.id} className="p-4 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded text-xs space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <strong className="text-[#12345A] text-sm">{e.subject}</strong>
                        <span className="font-semibold text-[#2878B9]">{e.status}</span>
                      </div>
                      <p className="font-mono-num text-[#202938]/75">{e.name} &middot; {e.phone} &middot; {e.email}</p>
                      <p className="text-[#202938]/85 leading-relaxed">{e.message}</p>
                      <div className="flex gap-2 pt-1">
                        {(['Reviewed', 'Resolved'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              await api.adminUpdateEnquiry(e.id, st);
                              await loadAll();
                            }}
                            className="px-2.5 py-1 bg-white border border-[#BFC8D2] rounded font-semibold cursor-pointer"
                          >
                            Mark {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#12345A]">Email &amp; WhatsApp Notification Log</h2>
              <p className="text-[11px] text-[#202938]/65">
                Email Provider: <strong>{settings?.email_configured ? 'Configured' : 'Set RESEND_API_KEY in env'}</strong> &middot;
                WhatsApp API: <strong>{settings?.whatsapp_configured ? 'Configured' : 'Set WHATSAPP_ACCESS_TOKEN in env'}</strong>
              </p>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#202938]/65">Notification logs appear automatically when orders or enquiries arrive.</p>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1 text-xs">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-3 bg-[#F4F6F8] border border-[#BFC8D2]/50 rounded space-y-1">
                      <div className="flex justify-between">
                        <strong className="uppercase text-[#12345A]">{n.channel} &middot; {n.event_type}</strong>
                        <span className="font-semibold text-[#2878B9]">{n.status}</span>
                      </div>
                      <p className="text-[#202938]/75 font-mono-num">To: {n.recipient}</p>
                      <p className="text-[#202938]/85 font-medium">{n.subject}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-6 max-w-4xl">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Business &amp; Payment Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Company Name</label>
                <input value={settingsDraft.company_name || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, company_name: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Tagline</label>
                <input value={settingsDraft.tagline || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Phone Number</label>
                <input value={settingsDraft.phone || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">WhatsApp Number (digits with country code)</label>
                <input value={settingsDraft.whatsapp || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Business Email</label>
                <input value={settingsDraft.email || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">GSTIN</label>
                <input value={settingsDraft.gstin || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, gstin: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#12345A]">Address</label>
                <input value={settingsDraft.address || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">GST Rate (%)</label>
                <input type="number" min="0" max="28" value={settingsDraft.tax_rate_percent ?? 18} onChange={(e) => setSettingsDraft({ ...settingsDraft, tax_rate_percent: Number(e.target.value) })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Flat Shipping Charge (INR)</label>
                <input type="number" min="0" value={settingsDraft.shipping_flat_rate ?? 850} onChange={(e) => setSettingsDraft({ ...settingsDraft, shipping_flat_rate: Number(e.target.value) })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Free Shipping Threshold (INR)</label>
                <input type="number" min="0" value={settingsDraft.free_shipping_threshold ?? 20000} onChange={(e) => setSettingsDraft({ ...settingsDraft, free_shipping_threshold: Number(e.target.value) })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
            </div>

            <div className="border-t border-[#BFC8D2]/60 pt-5 space-y-3">
              <h3 className="font-display text-xl font-bold text-[#12345A]">Bank Transfer Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <input placeholder="Account Holder Name" value={settingsDraft.bank_account_name || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, bank_account_name: e.target.value })} className="border border-[#BFC8D2] rounded px-3 py-2" />
                <input placeholder="Bank Name" value={settingsDraft.bank_name || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, bank_name: e.target.value })} className="border border-[#BFC8D2] rounded px-3 py-2" />
                <input placeholder="Account Number" value={settingsDraft.bank_account_number || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, bank_account_number: e.target.value })} className="border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                <input placeholder="IFSC Code" value={settingsDraft.bank_ifsc || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, bank_ifsc: e.target.value })} className="border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
              </div>
            </div>

            <div className="border-t border-[#BFC8D2]/60 pt-5 flex flex-wrap gap-6 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(settingsDraft.razorpay_enabled)} onChange={(e) => setSettingsDraft({ ...settingsDraft, razorpay_enabled: e.target.checked })} className="accent-[#12345A]" />
                <span>Enable Online Razorpay Payments</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(settingsDraft.cod_enabled)} onChange={(e) => setSettingsDraft({ ...settingsDraft, cod_enabled: e.target.checked })} className="accent-[#12345A]" />
                <span>Enable Cash on Delivery</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(settingsDraft.bank_transfer_enabled)} onChange={(e) => setSettingsDraft({ ...settingsDraft, bank_transfer_enabled: e.target.checked })} className="accent-[#12345A]" />
                <span>Enable Manual Bank Transfer</span>
              </label>
            </div>

            <button type="submit" className="px-6 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer">
              Save Business Settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
