import { useState } from 'react';
import { CheckCircle2, FileText, MessageCircle, Phone, RotateCcw, X } from 'lucide-react';
import { api, extractErrorMessage } from '../../lib/api';
import {
  formatDateTime,
  formatINR,
  ORDER_STATUS_LIST,
  type BusinessSettings,
  type Order,
  type OrderStatus,
} from '../../shared/types';
import { InvoiceModal } from '../InvoiceModal';

interface AdminOrdersTabProps {
  orders: Order[];
  settings: BusinessSettings | null;
  onRefresh: () => Promise<void>;
  notify: (msg: string, kind?: 'success' | 'error' | 'info') => void;
}

export function AdminOrdersTab({ orders, settings, onRefresh, notify }: AdminOrdersTabProps) {
  const [selected, setSelected] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [verifyTxn, setVerifyTxn] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [busy, setBusy] = useState(false);

  const visibleOrders =
    filterStatus === 'all' ? orders : orders.filter((o) => o.order_status === filterStatus);

  const openOrder = (order: Order) => {
    setSelected(order);
    setNextStatus(order.order_status);
    setStatusNote('');
    setVerifyTxn(order.utr_reference || '');
    setRefundAmount(String(order.total_amount));
    setRefundReason('');
  };

  const handleUpdateStatus = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await api.adminUpdateOrderStatus(selected.id, {
        status: nextStatus,
        note: statusNote,
      });
      setSelected(updated);
      await onRefresh();
      notify(`Order ${updated.order_number} updated to ${nextStatus}.`, 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await api.adminVerifyPayment(selected.id, {
        transaction_id: verifyTxn || 'MANUAL-VERIFIED',
        note: 'Offline payment verified by owner.',
      });
      setSelected(updated);
      await onRefresh();
      notify('Payment verified and marked as Paid.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async () => {
    if (!selected) return;
    const amt = Number(refundAmount);
    if (!Number.isFinite(amt) || amt <= 0 || !refundReason.trim()) {
      notify('Enter a valid refund amount and reason.', 'error');
      return;
    }
    setBusy(true);
    try {
      const updatedOrder = await api.adminRefund(selected.id, { amount: amt, reason: refundReason.trim() });
      setSelected(updatedOrder);
      await onRefresh();
      notify('Refund recorded successfully.', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-[#12345A]">Order Management</h2>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-[#BFC8D2] rounded-md px-3 py-2 text-xs font-medium bg-white"
        >
          <option value="all">All Orders ({orders.length})</option>
          {ORDER_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {st} ({orders.filter((o) => o.order_status === st).length})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#BFC8D2]/70 rounded-lg overflow-x-auto">
        <table className="w-full text-xs sm:text-sm min-w-[820px]">
          <thead className="bg-[#F4F6F8] text-[#12345A] border-b border-[#BFC8D2]/70">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Order ID</th>
              <th className="text-left px-4 py-3 font-semibold">Customer</th>
              <th className="text-left px-4 py-3 font-semibold">Items</th>
              <th className="text-right px-4 py-3 font-semibold">Total</th>
              <th className="text-left px-4 py-3 font-semibold">Payment</th>
              <th className="text-left px-4 py-3 font-semibold">Status</th>
              <th className="text-right px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#BFC8D2]/40">
            {visibleOrders.map((o) => (
              <tr key={o.id} className="hover:bg-[#F4F6F8]/50">
                <td className="px-4 py-3">
                  <div className="font-mono-num font-semibold text-[#12345A]">{o.order_number}</div>
                  <div className="text-[11px] text-[#202938]/60">{formatDateTime(o.created_at)}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-[#12345A]">{o.customer_name}</div>
                  <div className="text-[11px] font-mono-num text-[#202938]/65">{o.customer_phone}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#202938]/80">
                  {o.items.reduce((s, i) => s + i.quantity, 0)} unit(s) &middot; {o.items[0]?.sku}
                </td>
                <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#12345A]">
                  {formatINR(o.total_amount)}
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="uppercase text-[#202938]/75">{o.payment_method.replace('_', ' ')}</div>
                  <div
                    className={`font-semibold ${
                      o.payment_status === 'Paid'
                        ? 'text-emerald-700'
                        : o.payment_status === 'Failed'
                        ? 'text-[#E53935]'
                        : 'text-amber-700'
                    }`}
                  >
                    {o.payment_status}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-semibold text-[#2878B9]">{o.order_status}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded cursor-pointer"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#0B2240]/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 bg-[#F4F6F8] border-b border-[#BFC8D2]/70 flex items-center justify-between sticky top-0">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#12345A]">
                  Order <span className="font-mono-num">{selected.order_number}</span>
                </h3>
                <p className="text-xs text-[#202938]/65">{formatDateTime(selected.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(selected)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#12345A] border border-[#12345A]/30 rounded cursor-pointer hover:bg-white"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close order details"
                  className="p-1.5 text-[#202938]/70 hover:text-[#12345A] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-md space-y-1.5">
                  <p className="text-xs font-semibold text-[#2878B9]">CUSTOMER &amp; SHIPPING</p>
                  <p className="font-semibold text-[#12345A]">{selected.customer_name}</p>
                  <p className="text-xs font-mono-num text-[#202938]/80">{selected.customer_phone} &middot; {selected.customer_email}</p>
                  <p className="text-xs text-[#202938]/80 leading-relaxed pt-1">
                    {selected.shipping_address_snapshot.address_line}
                    {selected.shipping_address_snapshot.landmark
                      ? `, ${selected.shipping_address_snapshot.landmark}`
                      : ''}
                    <br />
                    {selected.shipping_address_snapshot.city}, {selected.shipping_address_snapshot.state} -{' '}
                    {selected.shipping_address_snapshot.pincode}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <a
                      href={`tel:${selected.customer_phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#12345A] bg-white border border-[#BFC8D2] rounded"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>
                    <a
                      href={`https://wa.me/${selected.customer_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${selected.customer_name}, regarding your NAGAR & COMPANY order ${selected.order_number}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 rounded"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Customer
                    </a>
                  </div>
                </div>

                <div className="p-4 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-md space-y-2">
                  <p className="text-xs font-semibold text-[#2878B9]">ORDER ACTIONS</p>
                  <div className="flex gap-2">
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                      className="flex-1 bg-white border border-[#BFC8D2] rounded px-3 py-2 text-xs font-semibold"
                    >
                      {ORDER_STATUS_LIST.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpdateStatus()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded cursor-pointer disabled:opacity-50"
                    >
                      Update Status
                    </button>
                  </div>
                  <input
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Dispatch / courier / update note (optional)"
                    className="w-full bg-white border border-[#BFC8D2] rounded px-3 py-2 text-xs"
                  />

                  {selected.payment_status !== 'Paid' && selected.payment_status !== 'Refunded' && (
                    <div className="pt-2 border-t border-[#BFC8D2]/60 space-y-2">
                      <div className="flex gap-2">
                        <input
                          value={verifyTxn}
                          onChange={(e) => setVerifyTxn(e.target.value)}
                          placeholder="UTR / Cash Ref ID"
                          className="flex-1 bg-white border border-[#BFC8D2] rounded px-3 py-1.5 text-xs font-mono-num"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleVerifyPayment()}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Paid
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="border border-[#BFC8D2]/70 rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#F4F6F8] border-b border-[#BFC8D2]/60 text-[#12345A]">
                    <tr>
                      <th className="text-left px-4 py-2.5">Product</th>
                      <th className="text-left px-3 py-2.5">SKU</th>
                      <th className="text-right px-3 py-2.5">Price</th>
                      <th className="text-right px-3 py-2.5">Qty</th>
                      <th className="text-right px-4 py-2.5">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#BFC8D2]/40">
                    {selected.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 font-medium text-[#12345A]">{item.product_name}</td>
                        <td className="px-3 py-2.5 font-mono-num text-[#202938]/70">{item.sku}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num">{formatINR(item.unit_price)}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num">{item.quantity}</td>
                        <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[#12345A]">
                          {formatINR(item.line_total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="px-4 py-3 bg-[#F4F6F8] flex flex-wrap justify-end gap-6 text-xs font-mono-num">
                  <span>Subtotal: <strong>{formatINR(selected.subtotal)}</strong></span>
                  <span>GST: <strong>{formatINR(selected.tax_amount)}</strong></span>
                  <span>Shipping: <strong>{formatINR(selected.shipping_charge)}</strong></span>
                  <span className="text-[#12345A] text-sm">Total: <strong>{formatINR(selected.total_amount)}</strong></span>
                </div>
              </div>

              {/* Refund & Status History */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#12345A]">Status History</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selected.status_history.map((h) => (
                      <div key={h.id} className="p-2.5 bg-[#F4F6F8] rounded text-xs">
                        <div className="flex justify-between">
                          <strong className="text-[#12345A]">{h.status}</strong>
                          <span className="text-[#202938]/60">{formatDateTime(h.created_at)}</span>
                        </div>
                        <p className="text-[#202938]/80 mt-0.5">{h.note} &mdash; {h.changed_by}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {selected.payment_status === 'Paid' && (
                  <div className="space-y-2 p-4 border border-[#BFC8D2]/70 rounded-md">
                    <h4 className="text-xs font-semibold text-[#12345A] inline-flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-[#E53935]" />
                      Record Refund
                    </h4>
                    <input
                      type="number"
                      min="1"
                      max={selected.total_amount}
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      placeholder="Refund amount (INR)"
                      className="w-full border border-[#BFC8D2] rounded px-3 py-1.5 text-xs font-mono-num"
                    />
                    <input
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Reason for refund"
                      className="w-full border border-[#BFC8D2] rounded px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRefund()}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#E53935] hover:bg-red-700 rounded cursor-pointer"
                    >
                      Process Refund
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {invoiceOrder && (
        <InvoiceModal order={invoiceOrder} config={settings} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}
