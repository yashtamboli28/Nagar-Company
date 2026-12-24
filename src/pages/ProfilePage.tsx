import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileText, LogOut, MapPin, Package, Trash2, User } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Address, Order } from '../shared/types';
import { formatDate, formatINR } from '../shared/types';
import { InvoiceModal } from '../components/InvoiceModal';

type Tab = 'orders' | 'addresses' | 'profile';

export function ProfilePage() {
  const { user, setUser, config, logoutCustomer, notify } = useStore();
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Order | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', email: '' });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [addrForm, setAddrForm] = useState({
    label: 'Warehouse / Workshop',
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
    is_default: true,
  });

  useEffect(() => {
    if (!user) return;
    setProfileForm({ full_name: user.full_name, phone: user.phone, email: user.email || '' });
    setAddrForm((prev) => ({ ...prev, full_name: user.full_name, phone: user.phone }));
    api
      .getMyOrders()
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
    api.getAddresses().then(setAddresses).catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="bg-[#F4F6F8] min-h-[calc(100vh-80px)] py-20 px-4">
        <div className="max-w-md mx-auto bg-white border border-[#BFC8D2]/70 rounded-lg p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#12345A]">Customer Portal</h1>
          <p className="text-sm text-[#202938]/75">Sign in to view your orders, invoices, and saved addresses.</p>
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md"
          >
            Sign In / Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateProfile(profileForm);
      setUser(updated);
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.changePassword(pwForm);
      setPwForm({ current_password: '', new_password: '' });
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.addAddress(addrForm);
      setAddresses((prev) => [...prev, created]);
      setAddrForm({
        label: 'Delivery Address',
        full_name: user.full_name,
        phone: user.phone,
        address_line: '',
        city: '',
        state: '',
        pincode: '',
        landmark: '',
        is_default: false,
      });
      notify('Delivery address saved.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await api.deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      notify('Address removed.', 'info');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="bg-[#F4F6F8] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#2878B9]">CUSTOMER ACCOUNT</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A]">
              {user.full_name}
            </h1>
            <p className="text-xs text-[#202938]/70 font-mono-num">
              {user.phone}
              {user.email ? ` · ${user.email}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logoutCustomer()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#E53935] border border-[#E53935]/40 hover:bg-red-50 rounded-md cursor-pointer self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'orders' as Tab, label: `My Orders (${orders.length})`, icon: Package },
            { id: 'addresses' as Tab, label: `Addresses (${addresses.length})`, icon: MapPin },
            { id: 'profile' as Tab, label: 'Profile & Security', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#12345A] text-white'
                    : 'bg-white text-[#12345A] border border-[#BFC8D2]/70 hover:bg-[#F4F6F8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <div className="h-40 bg-white rounded-lg animate-pulse" />
            ) : orders.length === 0 ? (
              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-12 text-center space-y-3">
                <p className="font-display text-2xl font-bold text-[#12345A]">No Orders Yet</p>
                <p className="text-sm text-[#202938]/70">Your wheel-rim orders and downloadable GST invoices will appear here.</p>
                <Link
                  to="/products"
                  className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] rounded-md"
                >
                  Explore Products
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#BFC8D2]/50">
                    <div>
                      <p className="font-mono-num text-sm font-bold text-[#12345A]">{order.order_number}</p>
                      <p className="text-xs text-[#202938]/65">
                        Placed {formatDate(order.created_at)} &middot; {order.payment_method.replace('_', ' ').toUpperCase()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="font-semibold text-[#2878B9]">Order: {order.order_status}</span>
                      <span
                        className={`font-semibold ${
                          order.payment_status === 'Paid'
                            ? 'text-emerald-700'
                            : order.payment_status === 'Failed'
                            ? 'text-[#E53935]'
                            : 'text-amber-700'
                        }`}
                      >
                        Payment: {order.payment_status}
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#12345A]">
                        {formatINR(order.total_amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#12345A] border border-[#12345A]/30 rounded hover:bg-[#F4F6F8] cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 text-xs">
                        <div className="w-12 h-12 bg-[#F4F6F8] rounded p-1 shrink-0">
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            className="w-full h-full object-contain mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#12345A] truncate">{item.product_name}</p>
                          <p className="text-[#202938]/65 font-mono-num">
                            {item.sku} &middot; {item.quantity} &times; {formatINR(item.unit_price)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              {addresses.length === 0 ? (
                <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-8 text-sm text-[#202938]/70">
                  No saved delivery addresses yet.
                </div>
              ) : (
                addresses.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 flex items-start justify-between gap-4"
                  >
                    <div className="text-sm space-y-1">
                      <p className="font-semibold text-[#12345A]">
                        {a.label} {a.is_default ? <span className="text-xs text-[#2878B9]">(Default)</span> : null}
                      </p>
                      <p className="text-[#202938]/85">{a.full_name} &middot; <span className="font-mono-num">{a.phone}</span></p>
                      <p className="text-xs text-[#202938]/75">
                        {a.address_line}{a.landmark ? `, ${a.landmark}` : ''}, {a.city}, {a.state} - {a.pincode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAddress(a.id)}
                      className="text-[#E53935] hover:opacity-75 p-1 cursor-pointer"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="lg:col-span-6 bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#12345A]">Add Delivery Address</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Label (e.g. Yard, Depot)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Phone"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="border border-[#BFC8D2] rounded-md px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <input
                required
                placeholder="Recipient Full Name"
                value={addrForm.full_name}
                onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                className="w-full border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Complete street address"
                value={addrForm.address_line}
                onChange={(e) => setAddrForm({ ...addrForm, address_line: e.target.value })}
                className="w-full border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="State"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  className="border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
                />
                <input
                  required
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="PIN"
                  value={addrForm.pincode}
                  onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })}
                  className="border border-[#BFC8D2] rounded-md px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <input
                placeholder="Landmark (optional)"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                className="w-full border border-[#BFC8D2] rounded-md px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
              >
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#12345A]">Update Personal Details</h2>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Full Name</label>
                <input
                  required
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Mobile Number</label>
                <input
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm font-mono-num"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">
                  Email Address <span className="font-normal text-[#202938]/60">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  placeholder="Optional"
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
              >
                Save Changes
              </button>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#12345A]">Change Password</h2>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Current Password</label>
                <input
                  required
                  type="password"
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">New Password (min 8 chars)</label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceModal
          order={selectedInvoice}
          config={config}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
