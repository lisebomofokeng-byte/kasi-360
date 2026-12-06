import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api } from './api';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const POLL_MS = 5000;

export function AppProvider({ children }) {
  const [me, setMe] = useState(null);
  const [meta, setMeta] = useState(null);
  const [orders, setOrders] = useState([]);
  const [protect, setProtect] = useState(null);
  const [cart, setCart] = useState({}); // key "shopId:productId" -> line
  const [modes, setModes] = useState({}); // shopId -> Collect | Delivery | Visit
  const [toastMsg, setToastMsg] = useState(null);
  const [adminKey, setAdminKey] = useState(null);
  const [offline, setOffline] = useState(false);
  const toastTimer = useRef(null);

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([api.orders(), api.protect()]);
      setOrders(o);
      setProtect(p);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [m, mt] = await Promise.all([api.me(), api.meta()]);
      setMe(m);
      setMeta(mt);
      setOffline(false);
      await refresh();
    } catch {
      setOffline(true);
    }
  }, [refresh]);

  useEffect(() => {
    loadAll();
    const t = setInterval(refresh, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => { clearInterval(t); sub.remove(); };
  }, [loadAll, refresh]);

  // Order status changes become toasts, like push notifications would.
  const lastStatus = useRef({});
  useEffect(() => {
    for (const o of orders) {
      const prev = lastStatus.current[o.id];
      if (prev !== undefined && prev !== o.status && o.status > 0 && o.status < 4) toast(`${o.shop.name}: ${o.statusLabel}`);
      lastStatus.current[o.id] = o.status;
    }
  }, [orders, toast]);

  const cartOps = useMemo(() => ({
    qty: (shopId, productId) => cart[`${shopId}:${productId}`]?.qty || 0,
    add: (shop, item) => setCart((c) => {
      const k = `${shop.id}:${item.id}`;
      if (!c[k]) toast(`Added ${item.n}`);
      return { ...c, [k]: { shopId: shop.id, shopName: shop.name, productId: item.id, name: item.n, price: item.p, qty: (c[k]?.qty || 0) + 1 } };
    }),
    remove: (shopId, productId) => setCart((c) => {
      const k = `${shopId}:${productId}`;
      if (!c[k]) return c;
      const next = { ...c };
      if (c[k].qty <= 1) delete next[k]; else next[k] = { ...c[k], qty: c[k].qty - 1 };
      return next;
    }),
    clear: () => setCart({}),
    count: Object.values(cart).reduce((t, l) => t + l.qty, 0),
    lines: Object.values(cart),
  }), [cart, toast]);

  const value = {
    me, setMe, meta, orders, setOrders, protect, setProtect, refresh, loadAll, offline,
    cart: cartOps, modes, setModes, toast, toastMsg, adminKey, setAdminKey,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
