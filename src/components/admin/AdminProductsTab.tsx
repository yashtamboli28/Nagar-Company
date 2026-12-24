import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, extractErrorMessage } from '../../lib/api';
import { formatINR, type Category, type Product } from '../../shared/types';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, kind?: 'success' | 'error' | 'info') => void;
}

const BRAND_RIM_IMAGES = [
  { label: 'Truck Rim', url: '/assets/brand/rim-truck.png' },
  { label: 'Bus Rim', url: '/assets/brand/rim-bus.png' },
  { label: 'LCV Rim', url: '/assets/brand/rim-lcv.png' },
  { label: 'Agricultural Rim', url: '/assets/brand/rim-agri.png' },
  { label: 'Industrial Rim', url: '/assets/brand/rim-industrial.png' },
];

export function AdminProductsTab({ products, categories, onRefresh, notify }: AdminProductsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category_id: categories[0]?.id || '',
    description: '',
    price: '',
    stock_quantity: '',
    low_stock_threshold: '8',
    material: '',
    finish: '',
    rim_diameter: '',
    rim_width: '',
    bolt_pattern: '',
    offset: '',
    centre_bore: '',
    load_capacity: '',
    weight_kg: '',
    vehicle_application: '',
    compatibility: '',
    image_url: '/assets/brand/rim-truck.png',
    is_featured: false,
    is_active: true,
    specs_text: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      sku: '',
      category_id: categories[0]?.id || '',
      description: '',
      price: '',
      stock_quantity: '20',
      low_stock_threshold: '8',
      material: 'High-Tensile Steel',
      finish: 'Metallic Silver Powder Coat',
      rim_diameter: '',
      rim_width: '',
      bolt_pattern: '',
      offset: '',
      centre_bore: '',
      load_capacity: '',
      weight_kg: '',
      vehicle_application: '',
      compatibility: '',
      image_url: '/assets/brand/rim-truck.png',
      is_featured: false,
      is_active: true,
      specs_text: 'Rim Type: Heavy Commercial\nDisc Thickness: 12 mm',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category_id: p.category_id,
      description: p.description,
      price: String(p.price),
      stock_quantity: String(p.stock_quantity),
      low_stock_threshold: String(p.low_stock_threshold),
      material: p.material,
      finish: p.finish,
      rim_diameter: p.rim_diameter,
      rim_width: p.rim_width,
      bolt_pattern: p.bolt_pattern,
      offset: p.offset,
      centre_bore: p.centre_bore,
      load_capacity: p.load_capacity,
      weight_kg: p.weight_kg,
      vehicle_application: p.vehicle_application,
      compatibility: p.compatibility,
      image_url: p.image_url,
      is_featured: p.is_featured,
      is_active: p.is_active,
      specs_text: Object.entries(p.specifications || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n'),
    });
    setModalOpen(true);
  };

  const parseSpecs = (text: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const line of text.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key && val) out[key] = val;
      }
    }
    return out;
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      sku: form.sku,
      category_id: form.category_id,
      description: form.description,
      price: Number(form.price),
      stock_quantity: Number(form.stock_quantity),
      low_stock_threshold: Number(form.low_stock_threshold),
      material: form.material,
      finish: form.finish,
      rim_diameter: form.rim_diameter,
      rim_width: form.rim_width,
      bolt_pattern: form.bolt_pattern,
      offset: form.offset,
      centre_bore: form.centre_bore,
      load_capacity: form.load_capacity,
      weight_kg: form.weight_kg,
      vehicle_application: form.vehicle_application,
      compatibility: form.compatibility,
      image_url: form.image_url,
      is_featured: form.is_featured,
      is_active: form.is_active,
      specifications: parseSpecs(form.specs_text),
    };
    try {
      if (editing) {
        await api.adminUpdateProduct(editing.id, payload);
        notify('Product updated and published to storefront.', 'success');
      } else {
        await api.adminCreateProduct(payload);
        notify('Product added to catalog.', 'success');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    try {
      await api.adminDeleteProduct(p.id);
      await onRefresh();
      notify(`Deleted ${p.sku}.`, 'info');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#12345A]">Product Management</h2>
          <p className="text-xs text-[#202938]/65">
            Commercial, agricultural &amp; industrial wheel rims only. Changes sync immediately to the live catalog.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      <div className="bg-white border border-[#BFC8D2]/70 rounded-lg overflow-x-auto">
        <table className="w-full text-xs sm:text-sm min-w-[780px]">
          <thead className="bg-[#F4F6F8] text-[#12345A] border-b border-[#BFC8D2]/70">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Product</th>
              <th className="text-left px-4 py-3 font-semibold">SKU / Size</th>
              <th className="text-left px-4 py-3 font-semibold">Category</th>
              <th className="text-right px-4 py-3 font-semibold">Price</th>
              <th className="text-right px-4 py-3 font-semibold">Stock</th>
              <th className="text-left px-4 py-3 font-semibold">Visibility</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#BFC8D2]/40">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#F4F6F8]/40">
                <td className="px-4 py-3 flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#F4F6F8] rounded p-1 shrink-0">
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-contain mix-blend-multiply" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#12345A] truncate max-w-[240px]">{p.name}</p>
                    <p className="text-[11px] text-[#202938]/60">{p.is_featured ? 'Featured' : 'Standard'}</p>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono-num text-xs">
                  <div>{p.sku}</div>
                  <div className="text-[#202938]/60">{p.rim_diameter} x {p.rim_width}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#202938]/80">{p.category_name}</td>
                <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#12345A]">
                  {formatINR(p.price)}
                </td>
                <td className={`px-4 py-3 text-right font-mono-num font-semibold ${p.stock_quantity <= p.low_stock_threshold ? 'text-[#E53935]' : 'text-emerald-700'}`}>
                  {p.stock_quantity}
                </td>
                <td className="px-4 py-3 text-xs font-medium">
                  {p.is_active ? 'Active' : 'Hidden'}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 text-[#12345A] hover:text-[#2878B9] cursor-pointer"
                    aria-label="Edit product"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p)}
                    className="p-1.5 text-[#E53935] hover:opacity-75 cursor-pointer"
                    aria-label="Delete product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B2240]/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto"
          >
            <div className="px-6 py-4 bg-[#F4F6F8] border-b border-[#BFC8D2]/70 flex items-center justify-between sticky top-0">
              <h3 className="font-display text-2xl font-bold text-[#12345A]">
                {editing ? 'Edit Product' : 'Add Wheel Rim Product'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Product Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">SKU *</label>
                  <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Category *</label>
                  <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 bg-white">
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Price (INR) *</label>
                  <input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Stock Quantity *</label>
                  <input required type="number" min="0" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Diameter *</label>
                  <input required placeholder='22.5"' value={form.rim_diameter} onChange={(e) => setForm({ ...form, rim_diameter: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Width *</label>
                  <input required placeholder='8.25"' value={form.rim_width} onChange={(e) => setForm({ ...form, rim_width: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Bolt Pattern</label>
                  <input placeholder="10 x 335 mm" value={form.bolt_pattern} onChange={(e) => setForm({ ...form, bolt_pattern: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Offset</label>
                  <input placeholder="165 mm" value={form.offset} onChange={(e) => setForm({ ...form, offset: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Centre Bore</label>
                  <input placeholder="281 mm" value={form.centre_bore} onChange={(e) => setForm({ ...form, centre_bore: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Load Capacity</label>
                  <input placeholder="3,550 kg" value={form.load_capacity} onChange={(e) => setForm({ ...form, load_capacity: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Weight</label>
                  <input placeholder="41.5 kg" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Low Stock Alert</label>
                  <input type="number" min="0" value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Material *</label>
                  <input required value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Finish *</label>
                  <input required value={form.finish} onChange={(e) => setForm({ ...form, finish: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#12345A]">Vehicle Application *</label>
                  <input required value={form.vehicle_application} onChange={(e) => setForm({ ...form, vehicle_application: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Product Image (Preset or URL)</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {BRAND_RIM_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setForm({ ...form, image_url: preset.url })}
                      className={`px-2.5 py-1 text-xs border rounded cursor-pointer ${
                        form.image_url === preset.url ? 'border-[#12345A] bg-[#F4F6F8] font-semibold' : 'border-[#BFC8D2]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 text-xs font-mono-num" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Description *</label>
                <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Compatibility</label>
                <input value={form.compatibility} onChange={(e) => setForm({ ...form, compatibility: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Extra Specifications (Key: Value per line)</label>
                <textarea rows={3} value={form.specs_text} onChange={(e) => setForm({ ...form, specs_text: e.target.value })} className="w-full border border-[#BFC8D2] rounded px-3 py-2 font-mono-num text-xs" />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="accent-[#12345A]" />
                  <span>Featured Product</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#12345A]" />
                  <span>Active on Storefront</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F4F6F8] border-t border-[#BFC8D2]/70 flex justify-end gap-3 sticky bottom-0">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold border border-[#BFC8D2] rounded bg-white cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded cursor-pointer disabled:opacity-50">
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
