import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  extractErrorMessage,
  setAdminToken,
  setCustomerToken,
  type PublicConfig,
} from '../lib/api';
import type { CartItem, Category, Product, Profile } from '../shared/types';

interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface AdminIdentity {
  id: string;
  full_name: string;
  email: string;
  role: 'admin';
}

interface StoreContextValue {
  config: PublicConfig | null;
  categories: Category[];
  user: Profile | null;
  adminUser: AdminIdentity | null;
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartTax: number;
  cartShipping: number;
  cartTotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: string) => void;
  refreshCatalogMeta: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateCartQty: (itemId: string, productId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string, productId: string) => Promise<void>;
  clearLocalCart: () => void;
  loginCustomer: (token: string, profile: Profile) => Promise<void>;
  logoutCustomer: () => Promise<void>;
  setUser: (profile: Profile | null) => void;
  loginAdmin: (token: string, admin: AdminIdentity) => void;
  logoutAdmin: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function computeTotals(subtotal: number, cfg: PublicConfig | null) {
  const taxRate = cfg?.tax_rate_percent ?? 18;
  const flatRate = cfg?.shipping_flat_rate ?? 850;
  const freeThreshold = cfg?.free_shipping_threshold ?? 20000;
  const tax = Math.round((subtotal * taxRate) / 100);
  const shipping = subtotal === 0 || subtotal >= freeThreshold ? 0 : flatRate;
  return { tax, shipping, total: subtotal + tax + shipping };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<Profile | null>(null);
  const [adminUser, setAdminUser] = useState<AdminIdentity | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, kind: ToastItem['kind'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalogMeta = useCallback(async () => {
    try {
      const [cfg, cats] = await Promise.all([api.getPublicConfig(), api.getCategories()]);
      if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
        setConfig(cfg);
      }
      if (Array.isArray(cats)) {
        setCategories(cats);
      }
    } catch {
      // Quiet retry on user navigation
    }
  }, []);

  useEffect(() => {
    void refreshCatalogMeta();
  }, [refreshCatalogMeta]);

  const refreshCart = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getCart();
      if (Array.isArray(res?.items)) {
        setCartItems(res.items);
      }
    } catch {
      // Ignore transient cart sync errors
    }
  }, [user]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (product.stock_quantity < 1) {
        notify(`${product.name} is currently out of stock.`, 'error');
        return;
      }
      if (user) {
        try {
          const res = await api.addCartItem(product.id, quantity);
          setCartItems(res.items);
          setCartOpen(true);
          notify(`Added ${product.name} to cart.`, 'success');
        } catch (err) {
          notify(extractErrorMessage(err), 'error');
        }
        return;
      }
      // Guest cart in memory before sign-in / checkout
      setCartItems((prev) => {
        const existing = prev.find((i) => i.product_id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock_quantity, existing.quantity + quantity);
          return prev.map((i) =>
            i.product_id === product.id
              ? { ...i, quantity: nextQty, line_total: nextQty * product.price }
              : i
          );
        }
        const safeQty = Math.min(product.stock_quantity, quantity);
        return [
          ...prev,
          {
            id: `guest_${product.id}`,
            product_id: product.id,
            quantity: safeQty,
            product,
            line_total: safeQty * product.price,
          },
        ];
      });
      setCartOpen(true);
      notify(`Added ${product.name} to cart.`, 'success');
    },
    [notify, user]
  );

  const updateCartQty = useCallback(
    async (itemId: string, productId: string, quantity: number) => {
      if (user && !itemId.startsWith('guest_')) {
        try {
          const res = await api.updateCartItem(itemId, quantity);
          setCartItems(res.items);
        } catch (err) {
          notify(extractErrorMessage(err), 'error');
        }
        return;
      }
      setCartItems((prev) => {
        if (quantity <= 0) return prev.filter((i) => i.product_id !== productId);
        return prev.map((i) => {
          if (i.product_id !== productId) return i;
          const maxStock = i.product?.stock_quantity ?? 999;
          const clamped = Math.min(maxStock, quantity);
          return {
            ...i,
            quantity: clamped,
            line_total: (i.product?.price ?? 0) * clamped,
          };
        });
      });
    },
    [notify, user]
  );

  const removeFromCart = useCallback(
    async (itemId: string, productId: string) => {
      if (user && !itemId.startsWith('guest_')) {
        try {
          const res = await api.removeCartItem(itemId);
          setCartItems(res.items);
        } catch (err) {
          notify(extractErrorMessage(err), 'error');
        }
        return;
      }
      setCartItems((prev) => prev.filter((i) => i.product_id !== productId));
    },
    [notify, user]
  );

  const clearLocalCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const loginCustomer = useCallback(
    async (token: string, profile: Profile) => {
      setCustomerToken(token);
      setUser(profile);
      // Merge any guest cart items into the authenticated customer's server cart
      const guestSnapshot = [...cartItems];
      try {
        for (const item of guestSnapshot) {
          if (item.id.startsWith('guest_')) {
            await api.addCartItem(item.product_id, item.quantity);
          }
        }
        const serverCart = await api.getCart();
        setCartItems(serverCart.items);
      } catch {
        // Keep cart usable
      }
    },
    [cartItems]
  );

  const logoutCustomer = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    }
    setCustomerToken(null);
    setUser(null);
    setCartItems([]);
    notify('Signed out successfully.', 'info');
  }, [notify]);

  const loginAdmin = useCallback((token: string, admin: AdminIdentity) => {
    setAdminToken(token);
    setAdminUser(admin);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
  }, []);

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0),
    [cartItems]
  );
  const { tax: cartTax, shipping: cartShipping, total: cartTotal } = useMemo(
    () => computeTotals(cartSubtotal, config),
    [cartSubtotal, config]
  );
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      config,
      categories,
      user,
      adminUser,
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
      notify,
      dismissToast,
      refreshCatalogMeta,
      refreshCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearLocalCart,
      loginCustomer,
      logoutCustomer,
      setUser,
      loginAdmin,
      logoutAdmin,
    }),
    [
      config,
      categories,
      user,
      adminUser,
      cartItems,
      cartCount,
      cartSubtotal,
      cartTax,
      cartShipping,
      cartTotal,
      cartOpen,
      searchOpen,
      toasts,
      notify,
      dismissToast,
      refreshCatalogMeta,
      refreshCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearLocalCart,
      loginCustomer,
      logoutCustomer,
      loginAdmin,
      logoutAdmin,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
