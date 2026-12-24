import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import type { Product } from '../shared/types';
import { formatINR } from '../shared/types';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const inStock = product.stock_quantity > 0;
  const lowStock = inStock && product.stock_quantity <= product.low_stock_threshold;

  return (
    <article className="group flex flex-col bg-white border border-[#BFC8D2]/70 rounded-lg overflow-hidden transition-shadow duration-200 hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-[4/3] bg-[#F4F6F8] flex items-center justify-center p-6 overflow-hidden border-b border-[#BFC8D2]/40"
      >
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
        />
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[#202938]/65">
          <span className="truncate">{product.category_name || 'Commercial Rims'}</span>
          <span className="font-mono-num shrink-0">{product.sku}</span>
        </div>

        <Link to={`/products/${product.slug}`} className="group-hover:text-[#2878B9] transition-colors">
          <h3 className="font-sans text-[15px] font-semibold leading-snug text-[#12345A] line-clamp-2 min-h-[2.6em]">
            {product.name}
          </h3>
        </Link>

        <div className="text-xs text-[#202938]/75 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono-num">{product.rim_diameter} x {product.rim_width}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.finish}</span>
        </div>

        <div className="text-xs text-[#202938]/65 truncate">{product.material}</div>

        <div className="mt-auto pt-3 border-t border-[#BFC8D2]/40 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-num text-lg font-semibold text-[#12345A]">
              {formatINR(product.price)}
            </span>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                !inStock
                  ? 'text-[#E53935]'
                  : lowStock
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {!inStock ? 'Out of stock' : lowStock ? `Low stock (${product.stock_quantity})` : `In stock (${product.stock_quantity})`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/products/${product.slug}`}
              className="py-2 px-3 text-center text-xs font-semibold text-[#12345A] border border-[#12345A]/30 rounded-md hover:bg-[#F4F6F8] transition-colors whitespace-nowrap"
            >
              View Details
            </Link>
            <button
              type="button"
              disabled={!inStock}
              onClick={() => void addToCart(product, 1)}
              className="py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#12345A] rounded-md hover:bg-[#2878B9] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
