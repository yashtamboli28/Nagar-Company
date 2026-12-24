import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../shared/types';

export function SiteLayout({ children }: { children: ReactNode }) {
  const {
    config,
    categories,
    user,
    cartItems,
    cartCount,
    cartSubtotal,
    cartTax,
    cartShipping,
    cartTotal,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    toasts,
    dismissToast,
    updateCartQty,
    removeFromCart,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, setSearchOpen]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Products' },
    { to: '/about', label: 'About Us' },
    { to: '/manufacturing', label: 'Manufacturing' },
    { to: '/contact', label: 'Contact' },
  ];

  const whatsappDigits = (config?.whatsapp || '918302666504').replace(/[^0-9]/g, '');
  const phoneDisplay = config?.phone || '+91 8302666504';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#202938]">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#BFC8D2]/70 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 focus-visible:outline-none">
            <img
              src="/assets/brand/nagar-logo.png"
              alt="NAGAR & COMPANY"
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </Link>

          {/* Zone 2: Single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#202938]">
            {navLinks.map((link) => {
              const active =
                link.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#E53935] text-[#12345A] font-semibold'
                      : 'border-transparent hover:text-[#2878B9] hover:border-[#2878B9]/40'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search wheel rims"
              className="p-2 text-[#12345A] hover:text-[#2878B9] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to={user ? '/account' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#12345A] hover:text-[#2878B9] transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              <span>{user ? user.full_name.split(' ')[0] : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="font-mono-num">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 text-[#12345A] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Search Dropdown */}
        {searchOpen && (
          <div className="border-t border-[#BFC8D2]/60 bg-[#F4F6F8] py-4 px-4 sm:px-6 lg:px-8 animate-fade-in">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto flex items-center gap-3"
            >
              <Search className="w-5 h-5 text-[#12345A]/70 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by rim size (e.g. 22.5), SKU, truck, bus, tractor, industrial..."
                autoFocus
                className="flex-1 bg-white border border-[#BFC8D2] rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#BFC8D2]/60 bg-white px-4 py-4 space-y-1 animate-fade-in">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="block py-2.5 px-3 text-sm font-medium text-[#12345A] hover:bg-[#F4F6F8] rounded-md"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-[#BFC8D2]/50 flex items-center gap-3">
              <Link
                to={user ? '/account' : '/login'}
                className="flex-1 text-center py-2.5 px-3 text-sm font-semibold text-[#12345A] border border-[#12345A]/30 rounded-md"
              >
                {user ? 'My Account & Orders' : 'Login / Register'}
              </Link>
              <Link
                to="/admin"
                className="py-2.5 px-3 text-sm font-medium text-[#202938]/75 hover:text-[#12345A]"
              >
                Admin
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Professional Navy Footer */}
      <footer className="bg-[#0B2240] text-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="inline-block bg-white rounded-md p-2.5">
              <img
                src="/assets/brand/nagar-logo.png"
                alt="NAGAR & COMPANY"
                className="h-12 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-[#BFC8D2] leading-relaxed">
              Manufacturers and suppliers of commercial, agricultural, and industrial wheel rims built for strength, reliability, and heavy-load service life.
            </p>
            <p className="text-xs font-semibold tracking-wider text-white/90">
              STRONGER &bull; SAFER &bull; LONGER
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg font-bold tracking-wide text-white mb-4">
              Rim Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-[#BFC8D2]">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/products?category=${encodeURIComponent(cat.id)}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-bold tracking-wide text-white mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-[#BFC8D2]">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/products" className="hover:text-white transition-colors">All Products</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link to="/manufacturing" className="hover:text-white transition-colors">Manufacturing</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link to="/account" className="hover:text-white transition-colors">My Orders</Link></li>
              <li><Link to="/admin" className="hover:text-white transition-colors">Owner Admin Portal</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold tracking-wide text-white mb-4">
              Contact Sales
            </h3>
            <p className="text-sm text-[#BFC8D2] flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#E53935] shrink-0" />
              <a href={`tel:${phoneDisplay.replace(/\s+/g, '')}`} className="hover:text-white font-mono-num">
                {phoneDisplay}
              </a>
            </p>
            <p className="text-sm text-[#BFC8D2]">
              {config?.email || 'sales@nagarcompany.in'}
            </p>
            <p className="text-sm text-[#BFC8D2] leading-relaxed">
              {config?.address || 'Industrial Area, Transport & Engineering Hub'}, {config?.city || 'Jaipur'}, {config?.state || 'Rajasthan'} - {config?.pincode || '302013'}
            </p>
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent('Hello NAGAR & COMPANY, I would like to enquire about wheel rims.')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Enquiry
            </a>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#BFC8D2]">
            <span>&copy; {new Date().getFullYear()} {config?.company_name || 'NAGAR & COMPANY'}. All rights reserved.</span>
            <span>Commercial, Heavy, Agricultural &amp; Industrial Wheel Rims Only</span>
          </div>
        </div>
      </footer>

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div
            className="fixed inset-0 bg-[#0B2240]/50 backdrop-blur-[1px]"
            onClick={() => setCartOpen(false)}
          />
          <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-fade-in">
            <div className="px-6 py-4 border-b border-[#BFC8D2]/70 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#12345A]">
                Shopping Cart <span className="font-mono-num text-base font-medium text-[#202938]/70">({cartCount})</span>
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="p-2 text-[#202938]/70 hover:text-[#12345A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cartItems.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <p className="text-sm text-[#202938]/70">Your cart is currently empty.</p>
                  <Link
                    to="/products"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md"
                  >
                    Browse Wheel Rims
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                cartItems.map((item) => {
                  const p = item.product;
                  if (!p) return null;
                  return (
                    <div
                      key={item.id}
                      className="flex gap-4 pb-4 border-b border-[#BFC8D2]/40"
                    >
                      <div className="w-20 h-20 bg-[#F4F6F8] border border-[#BFC8D2]/50 rounded-md p-2 shrink-0">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/products/${p.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="text-sm font-semibold text-[#12345A] hover:text-[#2878B9] line-clamp-2"
                        >
                          {p.name}
                        </Link>
                        <div className="text-xs text-[#202938]/60 font-mono-num mt-0.5">
                          {p.sku} &middot; {formatINR(p.price)} each
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#BFC8D2] rounded-md">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => void updateCartQty(item.id, item.product_id, item.quantity - 1)}
                              className="p-1.5 hover:bg-[#F4F6F8] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-mono-num font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => void updateCartQty(item.id, item.product_id, item.quantity + 1)}
                              className="p-1.5 hover:bg-[#F4F6F8] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-num text-sm font-semibold text-[#12345A]">
                              {formatINR(p.price * item.quantity)}
                            </span>
                            <button
                              type="button"
                              aria-label="Remove item"
                              onClick={() => void removeFromCart(item.id, item.product_id)}
                              className="text-[#E53935] hover:opacity-80 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="px-6 py-5 bg-[#F4F6F8] border-t border-[#BFC8D2]/70 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[#202938]/75">Subtotal</span>
                  <span className="font-mono-num font-medium">{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#202938]/75">GST ({config?.tax_rate_percent ?? 18}%)</span>
                  <span className="font-mono-num font-medium">{formatINR(cartTax)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#202938]/75">Shipping</span>
                  <span className="font-mono-num font-medium">
                    {cartShipping === 0 ? 'Free' : formatINR(cartShipping)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#12345A] pt-2 border-t border-[#BFC8D2]/60">
                  <span>Estimated Total</span>
                  <span className="font-mono-num">{formatINR(cartTotal)}</span>
                </div>
                <Link
                  to="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md transition-colors"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0 no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-3 px-4 py-3 rounded-md shadow-lg text-sm font-medium border animate-fade-in ${
                t.kind === 'error'
                  ? 'bg-[#E53935] text-white border-[#E53935]'
                  : t.kind === 'success'
                  ? 'bg-[#12345A] text-white border-[#12345A]'
                  : 'bg-white text-[#12345A] border-[#BFC8D2]'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-80 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
