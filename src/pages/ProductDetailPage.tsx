import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingCart, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../shared/types';
import { formatINR } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, config } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getProduct(id)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setActiveImage(res.product.images?.[0]?.image_url || res.product.image_url);
        setQty(1);
      })
      .catch(() => {
        if (active) setError('Wheel rim not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-[460px] bg-[#F4F6F8] rounded-lg animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#12345A]">Product Not Found</h1>
        <p className="text-sm text-[#202938]/75">{error || 'This rim listing is unavailable.'}</p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] rounded-md"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Products
        </Link>
      </div>
    );
  }

  const inStock = product.stock_quantity > 0;
  const whatsappDigits = (config?.whatsapp || '918302666504').replace(/[^0-9]/g, '');

  const coreSpecs = [
    { label: 'SKU', value: product.sku },
    { label: 'Category', value: product.category_name || 'Commercial Rims' },
    { label: 'Vehicle Application', value: product.vehicle_application },
    { label: 'Rim Diameter', value: product.rim_diameter },
    { label: 'Rim Width', value: product.rim_width },
    { label: 'Bolt Pattern (PCD)', value: product.bolt_pattern },
    { label: 'Offset', value: product.offset },
    { label: 'Centre Bore', value: product.centre_bore },
    { label: 'Load Capacity', value: product.load_capacity },
    { label: 'Material', value: product.material },
    { label: 'Finish', value: product.finish },
    { label: 'Approximate Weight', value: product.weight_kg },
  ].filter((row) => row.value);

  const extraSpecs = Object.entries(product.specifications || {});

  const handleBuyNow = async () => {
    await addToCart(product, qty);
    navigate('/checkout');
  };

  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-2 text-xs text-[#202938]/65 mb-6">
          <Link to="/products" className="hover:text-[#12345A] inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Products
          </Link>
          <span>/</span>
          <Link
            to={`/products?category=${encodeURIComponent(product.category_id)}`}
            className="hover:text-[#12345A]"
          >
            {product.category_name}
          </Link>
          <span>/</span>
          <span className="font-mono-num text-[#12345A]">{product.sku}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Image Gallery */}
          <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
            <div className="aspect-[4/3] bg-[#F4F6F8] border border-[#BFC8D2]/70 rounded-lg p-8 flex items-center justify-center">
              <img
                src={activeImage || product.image_url}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img.image_url)}
                    className={`aspect-square bg-[#F4F6F8] border rounded-md p-2 cursor-pointer ${
                      activeImage === img.image_url ? 'border-[#12345A] ring-2 ring-[#2878B9]/30' : 'border-[#BFC8D2]/60'
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt={img.alt_text}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2 border-b border-[#BFC8D2]/50 pb-5">
              <p className="text-xs font-semibold tracking-wider text-[#2878B9]">
                {product.category_name} &middot; <span className="font-mono-num">{product.sku}</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] leading-tight">
                {product.name}
              </h1>
              <div className="flex flex-wrap items-baseline gap-4 pt-2">
                <span className="font-mono-num text-3xl font-bold text-[#12345A]">
                  {formatINR(product.price)}
                </span>
                <span className="text-xs text-[#202938]/65">
                  Excl. GST ({config?.tax_rate_percent ?? 18}%)
                </span>
                <span
                  className={`text-sm font-semibold ${
                    inStock ? 'text-emerald-700' : 'text-[#E53935]'
                  }`}
                >
                  {inStock ? `${product.stock_quantity} units available` : 'Out of stock'}
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#202938]/85 leading-relaxed">
              {product.description}
            </p>

            {product.compatibility && (
              <div className="p-4 bg-[#F4F6F8] border border-[#BFC8D2]/60 rounded-md text-sm">
                <span className="font-semibold text-[#12345A]">Vehicle &amp; Tyre Compatibility: </span>
                <span className="text-[#202938]/85">{product.compatibility}</span>
              </div>
            )}

            {/* Quantity & Actions */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-[#12345A]">Quantity</span>
                <div className="inline-flex items-center border border-[#BFC8D2] rounded-md">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2.5 hover:bg-[#F4F6F8] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-5 font-mono-num text-sm font-semibold">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!inStock || qty >= product.stock_quantity}
                    onClick={() => setQty((q) => Math.min(product.stock_quantity, q + 1))}
                    className="p-2.5 hover:bg-[#F4F6F8] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="font-mono-num text-xs text-[#202938]/70">
                  Total: {formatINR(product.price * qty)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => void addToCart(product, qty)}
                  className="py-3 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#12345A] bg-white border-2 border-[#12345A] rounded-md hover:bg-[#F4F6F8] disabled:opacity-45 cursor-pointer transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => void handleBuyNow()}
                  className="py-3 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md disabled:opacity-45 cursor-pointer transition-colors"
                >
                  Buy Now
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#202938]/75">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#2878B9]" />
                  Free freight shipping above {formatINR(config?.free_shipping_threshold ?? 20000)}
                </span>
                <a
                  href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hello NAGAR & COMPANY, I have an enquiry about ${product.name} (${product.sku}).`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
                >
                  <MessageCircle className="w-4 h-4" />
                  Ask sales on WhatsApp
                </a>
              </div>
            </div>

            {/* Technical Specifications */}
            <div className="pt-6">
              <h2 className="font-display text-2xl font-bold text-[#12345A] mb-4">
                Technical Specifications
              </h2>
              <div className="border border-[#BFC8D2]/70 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#BFC8D2]/50">
                    {coreSpecs.map((spec) => (
                      <tr key={spec.label} className="even:bg-[#F4F6F8]/60">
                        <th className="text-left font-medium text-[#202938]/75 px-4 py-2.5 w-2/5">
                          {spec.label}
                        </th>
                        <td className="px-4 py-2.5 font-mono-num text-[#12345A] font-medium">
                          {spec.value}
                        </td>
                      </tr>
                    ))}
                    {extraSpecs.map(([label, value]) => (
                      <tr key={label} className="even:bg-[#F4F6F8]/60">
                        <th className="text-left font-medium text-[#202938]/75 px-4 py-2.5 w-2/5">
                          {label}
                        </th>
                        <td className="px-4 py-2.5 text-[#12345A] font-medium">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#BFC8D2]/60">
            <h2 className="font-display text-3xl font-bold text-[#12345A] mb-6">
              Related Wheel Rims
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
