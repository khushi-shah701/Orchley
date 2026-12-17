import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const StoreContext = createContext(null);

function getOrCreateSessionId() {
  let sid = localStorage.getItem('orchley_session_id');
  if (!sid) {
    sid = `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('orchley_session_id', sid);
  }
  return sid;
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function StoreProvider({ children }) {
  const [sessionId] = useState(getOrCreateSessionId);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: 0,
    shipping: 0,
    freeShippingThreshold: 999,
    amountForFreeShipping: 999,
    total: 0
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProductId, setQuickViewProductId] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackOpen, setIsTrackOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [orderCompletedVersion, setOrderCompletedVersion] = useState(0);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2800);
  }, []);

  const apiFetch = useCallback(async (url, options = {}) => {
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const targetUrl = apiBase && url.startsWith('/api') ? `${apiBase}${url}` : url;
    const headers = {
      'Content-Type': 'application/json',
      'X-Session-Id': sessionId,
      ...(options.headers || {})
    };
    const res = await fetch(targetUrl, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong. Please try again.');
    }
    return data;
  }, [sessionId]);

  const loadCart = useCallback(async () => {
    try {
      const data = await apiFetch('/api/cart');
      setCart(data);
    } catch {
      // Ignore cart load failure during initial mount
    }
  }, [apiFetch]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const selectVariant = useCallback((productId, variantId) => {
    setSelectedVariants((prev) => ({ ...prev, [productId]: variantId }));
  }, []);

  const getSelectedVariant = useCallback((product) => {
    if (!product?.variants?.length) return null;
    const chosenId = selectedVariants[product.id];
    return product.variants.find((v) => v.id === chosenId) || product.variants[0];
  }, [selectedVariants]);

  const addToCart = useCallback(async (productId, variantId, quantity = 1) => {
    try {
      const nextCart = await apiFetch('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId, variantId, quantity })
      });
      setCart(nextCart);
      setIsCartOpen(true);
      showToast('Added fresh pack to your Harvest Bag');
    } catch (err) {
      showToast(err.message);
    }
  }, [apiFetch, showToast]);

  const updateCartQty = useCallback(async (itemId, quantity) => {
    try {
      const nextCart = await apiFetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity })
      });
      setCart(nextCart);
    } catch (err) {
      showToast(err.message);
    }
  }, [apiFetch, showToast]);

  const removeCartItem = useCallback(async (itemId) => {
    try {
      const nextCart = await apiFetch(`/api/cart/${itemId}`, { method: 'DELETE' });
      setCart(nextCart);
    } catch (err) {
      showToast(err.message);
    }
  }, [apiFetch, showToast]);

  const notifyOrderCompleted = useCallback(() => {
    setOrderCompletedVersion((v) => v + 1);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        apiFetch,
        cart,
        loadCart,
        addToCart,
        updateCartQty,
        removeCartItem,
        selectedVariants,
        selectVariant,
        getSelectedVariant,
        isCartOpen,
        setIsCartOpen,
        quickViewProductId,
        setQuickViewProductId,
        isCheckoutOpen,
        setIsCheckoutOpen,
        isTrackOpen,
        setIsTrackOpen,
        toastMessage,
        showToast,
        orderCompletedVersion,
        notifyOrderCompleted
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
