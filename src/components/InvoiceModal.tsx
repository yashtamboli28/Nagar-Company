import { Printer, X } from 'lucide-react';
import type { BusinessSettings, Order } from '../shared/types';
import { formatDateTime, formatINR } from '../shared/types';

interface InvoiceModalProps {
  order: Order;
  config: BusinessSettings | null;
  onClose: () => void;
}

export function InvoiceModal({ order, config, onClose }: InvoiceModalProps) {
  const addr = order.shipping_address_snapshot;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B2240]/60 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full overflow-hidden">
        <div className="px-6 py-4 bg-[#F4F6F8] border-b border-[#BFC8D2]/70 flex items-center justify-between no-print">
          <h2 className="font-display text-2xl font-bold text-[#12345A]">
            Tax Invoice &middot; <span className="font-mono-num text-lg">{order.order_number}</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 text-[#202938]/70 hover:text-[#12345A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-sm">
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-[#BFC8D2]/70 pb-5">
            <div className="space-y-1.5">
              <img
                src="/assets/brand/nagar-logo.png"
                alt="NAGAR & COMPANY"
                className="h-12 w-auto object-contain"
              />
              <p className="text-xs text-[#202938]/75">
                {config?.address || 'Industrial Area, Transport & Engineering Hub'}, {config?.city || 'Jaipur'}, {config?.state || 'Rajasthan'} - {config?.pincode || '302013'}
              </p>
              <p className="text-xs text-[#202938]/75 font-mono-num">
                Phone: {config?.phone || '+91 8302666504'} &middot; Email: {config?.email || 'sales@nagarcompany.in'}
              </p>
              <p className="text-xs text-[#202938]/75 font-mono-num">
                GSTIN: {config?.gstin || 'Unconfigured'}
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <p className="font-display text-2xl font-bold text-[#12345A]">INVOICE</p>
              <p className="font-mono-num text-xs text-[#202938]/80">Order: {order.order_number}</p>
              <p className="text-xs text-[#202938]/70">{formatDateTime(order.created_at)}</p>
              <p className="text-xs font-semibold text-[#12345A]">
                Status: {order.order_status} &middot; Payment: {order.payment_status}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-[#2878B9] mb-1">BILL &amp; SHIP TO</p>
              <p className="font-semibold text-[#12345A]">{addr.full_name}</p>
              <p className="text-xs text-[#202938]/80 leading-relaxed mt-0.5">
                {addr.address_line}
                {addr.landmark ? `, ${addr.landmark}` : ''}
                <br />
                {addr.city}, {addr.state} - {addr.pincode}
              </p>
              <p className="text-xs text-[#202938]/75 font-mono-num mt-1">
                {addr.phone}
                {addr.email ? ` · ${addr.email}` : ''}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold text-[#2878B9] mb-1">PAYMENT DETAILS</p>
              <p className="font-semibold text-[#12345A] uppercase">{order.payment_method.replace('_', ' ')}</p>
              {order.utr_reference && (
                <p className="text-xs font-mono-num text-[#202938]/80 mt-0.5">UTR: {order.utr_reference}</p>
              )}
              {order.payment?.transaction_id && (
                <p className="text-xs font-mono-num text-[#202938]/80 mt-0.5">
                  Txn: {order.payment.transaction_id}
                </p>
              )}
            </div>
          </div>

          <div className="border border-[#BFC8D2]/70 rounded-md overflow-hidden">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-[#F4F6F8] text-[#12345A] border-b border-[#BFC8D2]/70">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Product</th>
                  <th className="text-left px-3 py-2.5 font-semibold">SKU</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Rate</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Qty</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#BFC8D2]/40">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 font-medium text-[#12345A]">{item.product_name}</td>
                    <td className="px-3 py-2.5 font-mono-num text-xs text-[#202938]/75">{item.sku}</td>
                    <td className="px-3 py-2.5 text-right font-mono-num">{formatINR(item.unit_price)}</td>
                    <td className="px-3 py-2.5 text-right font-mono-num">{item.quantity}</td>
                    <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[#12345A]">
                      {formatINR(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#202938]/75">Subtotal</span>
                <span className="font-mono-num">{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#202938]/75">GST ({config?.tax_rate_percent ?? 18}%)</span>
                <span className="font-mono-num">{formatINR(order.tax_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#202938]/75">Shipping</span>
                <span className="font-mono-num">
                  {order.shipping_charge === 0 ? 'Free' : formatINR(order.shipping_charge)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#12345A]/30 text-base font-bold text-[#12345A]">
                <span>Total Amount</span>
                <span className="font-mono-num">{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#202938]/60 border-t border-[#BFC8D2]/50 pt-4 text-center">
            This is a computer-generated order invoice from {config?.company_name || 'NAGAR & COMPANY'}. Commercial, agricultural &amp; industrial wheel rims supply.
          </p>
        </div>
      </div>
    </div>
  );
}
