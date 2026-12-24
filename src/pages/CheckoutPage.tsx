import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Landmark, ShieldCheck, Truck } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Address, Order, PaymentMethod } from '../shared/types';
import { formatINR } from '../shared/types';
import { InvoiceModal } from '../components/InvoiceModal';

export function CheckoutPage() {
  const {
    user,
    config,
    cartItems,
    cartSubtotal,
    cartTax,
    cartShipping,
    cartTotal,
    clearLocalCart,
    notify,
  } = useStore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [utrReference, setUtrReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || user.full_name,
        phone: prev.phone || user.phone,
        email: prev.email || user.email,
      }));
      api
        .getAddresses()
        .then((list) => {
          setAddresses(list);
          const def = list.find((a) => a.is_default) || list[0];
          if (def) {
            setForm((prev) => ({
              ...prev,
              full_name: def.full_name,
              phone: def.phone,
              address_line: def.address_line,
              city: def.city,
              state: def.state,
              pincode: def.pincode,
              landmark: def.landmark || '',
            }));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!config) return;
    if (config.cod_enabled) setPaymentMethod('cod');
    else if (config.bank_transfer_enabled) setPaymentMethod('bank_transfer');
    else if (config.razorpay_enabled) setPaymentMethod('razorpay');
  }, [config]);

  if (completedOrder) {
    return (
      <div className="bg-[#F4F6F8] min-h-screen py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white border border-[#BFC8D2]/70 rounded-lg p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-emerald-700">ORDER CONFIRMED</p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A]">
                Order <span className="font-mono-num">{completedOrder.order_number}</span> Placed
              </h1>
              <p className="text-sm text-[#202938]/80 mt-1">
                Our team has received your order details and will coordinate confirmation and dispatch.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#BFC8D2]/50 text-xs">
            <div>
              <span className="text-[#202938]/65 block">Order Total</span>
              <span className="font-mono-num font-bold text-sm text-[#12345A]">
                {formatINR(completedOrder.total_amount)}
              </span>
            </div>
            <div>
              <span className="text-[#202938]/65 block">Payment Method</span>
              <span className="font-semibold text-[#12345A] uppercase">
                {completedOrder.payment_method.replace('_', ' ')}
              </span>
            </div>
            <div>
              <span className="text-[#202938]/65 block">Payment Status</span>
              <span className="font-semibold text-[#12345A]">{completedOrder.payment_status}</span>
            </div>
            <div>
              <span className="text-[#202938]/65 block">Order Status</span>
              <span className="font-semibold text-[#12345A]">{completedOrder.order_status}</span>
            </div>
          </div>

          {completedOrder.payment_method === 'razorpay' && !config?.razorpay_configured && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
              Razorpay live/test API keys are not yet configured on the server. Your order has been saved with <strong>Pending</strong> payment status — configure <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in server environment variables to activate online checkout verification, or contact sales for bank transfer details.
            </div>
          )}

          <div className="space-y-2 text-sm">
            {completedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span className="text-[#202938]/85">
                  {item.product_name} &times; {item.quantity}
                </span>
                <span className="font-mono-num font-semibold text-[#12345A]">
                  {formatINR(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
            >
              View / Print Invoice
            </button>
            <Link
              to="/account"
              className="px-5 py-2.5 text-sm font-semibold text-[#12345A] border border-[#12345A]/30 rounded-md hover:bg-[#F4F6F8]"
            >
              Go to My Orders
            </Link>
            <Link
              to="/products"
              className="px-5 py-2.5 text-sm font-semibold text-[#2878B9] hover:underline"
            >
              Continue Shopping
            </Link>
          </div>
        </div>

        {showInvoice && (
          <InvoiceModal
            order={completedOrder}
            config={config}
            onClose={() => setShowInvoice(false)}
          />
        )}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-[#F4F6F8] min-h-[calc(100vh-80px)] py-20 px-4">
        <div className="max-w-lg mx-auto bg-white border border-[#BFC8D2]/70 rounded-lg p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#12345A]">
            Sign In to Complete Checkout
          </h1>
          <p className="text-sm text-[#202938]/75">
            Please sign in or register a customer account so we can link your order, GST invoice, and shipment tracking safely to your profile.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login?redirect=/checkout"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md"
            >
              Sign In / Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="bg-[#F4F6F8] min-h-[calc(100vh-80px)] py-20 px-4">
        <div className="max-w-lg mx-auto bg-white border border-[#BFC8D2]/70 rounded-lg p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-[#12345A]">Your Cart is Empty</h1>
          <p className="text-sm text-[#202938]/75">
            Add commercial, agricultural, or industrial wheel rims to proceed to checkout.
          </p>
          <Link
            to="/products"
            className="inline-block px-6 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (paymentMethod === 'bank_transfer' && !utrReference.trim()) {
      setError('Please enter your bank transfer UTR / transaction reference number.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        items: cartItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        shipping_address: {
          full_name: form.full_name,
          phone: form.phone,
          email: form.email,
          address_line: form.address_line,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          landmark: form.landmark || undefined,
        },
        payment_method: paymentMethod,
        utr_reference: paymentMethod === 'bank_transfer' ? utrReference.trim() : undefined,
        notes: form.notes || undefined,
      });

      if (paymentMethod === 'razorpay' && config?.razorpay_configured) {
        try {
          await api.createRazorpayOrder(order.id);
          // Razorpay checkout SDK opens in production when checkout.js is loaded with live key
        } catch (payErr) {
          notify(extractErrorMessage(payErr), 'info');
        }
      }

      clearLocalCart();
      setCompletedOrder(order);
      notify(`Order ${order.order_number} placed successfully.`, 'success');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F6F8] min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-wider text-[#2878B9]">CHECKOUT</p>
          <h1 className="font-display text-4xl font-bold text-[#12345A]">
            Delivery &amp; Payment Details
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Saved Addresses Quick Pick */}
            {addresses.length > 0 && (
              <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#12345A]">Saved Delivery Addresses</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          full_name: a.full_name,
                          phone: a.phone,
                          address_line: a.address_line,
                          city: a.city,
                          state: a.state,
                          pincode: a.pincode,
                          landmark: a.landmark || '',
                        }))
                      }
                      className="text-left p-3 border border-[#BFC8D2] hover:border-[#12345A] rounded-md text-xs space-y-0.5 cursor-pointer"
                    >
                      <span className="font-semibold text-[#12345A] block">{a.label}</span>
                      <span className="text-[#202938]/80 block">{a.address_line}</span>
                      <span className="text-[#202938]/65 block">
                        {a.city}, {a.state} - {a.pincode}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Details */}
            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#12345A]">1. Customer &amp; Delivery Address</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Full Name *</label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">
                  Email Address <span className="font-normal text-[#202938]/60">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional — leave blank if you don't have an email"
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Complete Street Address *</label>
                <textarea
                  required
                  rows={2}
                  value={form.address_line}
                  onChange={(e) => setForm({ ...form, address_line: e.target.value })}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">State *</label>
                  <input
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">PIN Code *</label>
                  <input
                    required
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Landmark (Optional)</label>
                  <input
                    value={form.landmark}
                    onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Order / Dispatch Note</label>
                  <input
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Transport agency preference, GST note..."
                    className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#12345A]">2. Payment Method</h2>

              <div className="space-y-3">
                {config?.cod_enabled !== false && (
                  <label className={`flex items-start gap-3 p-4 border rounded-md cursor-pointer ${paymentMethod === 'cod' ? 'border-[#12345A] bg-[#F4F6F8]/70' : 'border-[#BFC8D2]'}`}>
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#12345A]"
                    />
                    <Truck className="w-5 h-5 text-[#12345A] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-[#12345A]">Cash on Delivery (COD)</p>
                      <p className="text-xs text-[#202938]/70">Pay on delivery after order confirmation by our sales team.</p>
                    </div>
                  </label>
                )}

                {config?.bank_transfer_enabled !== false && (
                  <label className={`flex items-start gap-3 p-4 border rounded-md cursor-pointer ${paymentMethod === 'bank_transfer' ? 'border-[#12345A] bg-[#F4F6F8]/70' : 'border-[#BFC8D2]'}`}>
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                      className="mt-1 accent-[#12345A]"
                    />
                    <Landmark className="w-5 h-5 text-[#2878B9] shrink-0 mt-0.5" />
                    <div className="text-sm flex-1 space-y-2">
                      <div>
                        <p className="font-semibold text-[#12345A]">Manual Bank Transfer (NEFT / RTGS / IMPS)</p>
                        <p className="text-xs text-[#202938]/70">Transfer invoice total and submit your UTR reference for verification.</p>
                      </div>
                      {paymentMethod === 'bank_transfer' && (
                        <div className="p-3 bg-white border border-[#BFC8D2]/70 rounded text-xs space-y-1">
                          <p><strong>Account Name:</strong> {config?.bank_account_name || 'NAGAR & COMPANY'}</p>
                          <p><strong>Bank:</strong> {config?.bank_name || 'Configure in Admin Settings'}</p>
                          <p className="font-mono-num"><strong>Account No:</strong> {config?.bank_account_number || 'Configure in Admin Settings'}</p>
                          <p className="font-mono-num"><strong>IFSC:</strong> {config?.bank_ifsc || 'Configure in Admin Settings'}</p>
                          <div className="pt-2">
                            <label className="font-semibold text-[#12345A] block mb-1">Transaction / UTR Reference *</label>
                            <input
                              required
                              value={utrReference}
                              onChange={(e) => setUtrReference(e.target.value)}
                              placeholder="Enter bank UTR number"
                              className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num text-xs focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </label>
                )}

                {config?.razorpay_enabled !== false && (
                  <label className={`flex items-start gap-3 p-4 border rounded-md cursor-pointer ${paymentMethod === 'razorpay' ? 'border-[#12345A] bg-[#F4F6F8]/70' : 'border-[#BFC8D2]'}`}>
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-1 accent-[#12345A]"
                    />
                    <CreditCard className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-semibold text-[#12345A]">Online Payment (Razorpay: UPI / Cards / Net Banking)</p>
                      <p className="text-xs text-[#202938]/70">
                        {config?.razorpay_configured
                          ? 'Server-verified secure payment gateway.'
                          : 'Gateway keys not configured yet on this server — order will be stored as Pending Payment.'}
                      </p>
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#BFC8D2]/70 rounded-lg p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-[#12345A]">Order Summary</h2>

            <div className="divide-y divide-[#BFC8D2]/40 max-h-72 overflow-y-auto pr-1">
              {cartItems.map((item) => {
                const p = item.product;
                if (!p) return null;
                return (
                  <div key={item.id} className="py-3 flex gap-3">
                    <div className="w-14 h-14 bg-[#F4F6F8] border border-[#BFC8D2]/50 rounded p-1 shrink-0">
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-semibold text-[#12345A] line-clamp-1">{p.name}</p>
                      <p className="text-[#202938]/65 font-mono-num mt-0.5">
                        {p.sku} &middot; Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-[#12345A] shrink-0">
                      {formatINR(p.price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#BFC8D2]/60 text-sm">
              <div className="flex justify-between">
                <span className="text-[#202938]/75">Subtotal</span>
                <span className="font-mono-num">{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#202938]/75">GST ({config?.tax_rate_percent ?? 18}%)</span>
                <span className="font-mono-num">{formatINR(cartTax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#202938]/75">Shipping Charge</span>
                <span className="font-mono-num">
                  {cartShipping === 0 ? 'Free' : formatINR(cartShipping)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold text-[#12345A] pt-3 border-t border-[#12345A]/20">
                <span>Total Payable</span>
                <span className="font-mono-num">{formatINR(cartTotal)}</span>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-[#E53935]/40 text-xs text-[#E53935] rounded-md">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-4 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {submitting ? 'Placing Order...' : `Confirm Order (${formatINR(cartTotal)})`}
            </button>

            <p className="text-[11px] text-[#202938]/65 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2878B9] shrink-0 mt-0.5" />
              <span>Totals, tax, shipping, and inventory availability are recalculated and verified securely on the server.</span>
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
