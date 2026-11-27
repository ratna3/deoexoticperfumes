'use client';

import { createContext, useContext, useState, useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'deo-exotic-cart';
const EMPTY_CART = [];

let cachedRaw = null;
let cachedItems = EMPTY_CART;
const listeners = new Set();

function parseCart(raw) {
  if (!raw) return EMPTY_CART;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CART;
    return parsed.filter(
      (i) =>
        i &&
        typeof i === 'object' &&
        i.id !== undefined &&
        typeof i.price === 'number' &&
        Number.isFinite(i.price) &&
        i.price >= 0 &&
        Number.isInteger(i.quantity) &&
        i.quantity > 0
    );
  } catch {
    return EMPTY_CART;
  }
}

function getSnapshot() {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    cachedItems = parseCart(raw);
    return cachedItems;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot() {
  return EMPTY_CART;
}

function subscribe(listener) {
  listeners.add(listener);
  const handleStorage = (e) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

function writeCart(nextItems) {
  const raw = JSON.stringify(nextItems);
  cachedRaw = raw;
  cachedItems = nextItems;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((listener) => listener());
}

const CartContext = createContext();

export function CartProvider({ children }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const addItem = useCallback((product, quantity = 1) => {
    const prev = getSnapshot();
    const existing = prev.find((i) => i.id === product.id);
    const next = existing
      ? prev.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i))
      : [...prev, { ...product, quantity }];
    writeCart(next);
  }, []);

  const removeItem = useCallback((id) => {
    writeCart(getSnapshot().filter((i) => i.id !== id));
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    if (quantity <= 0) {
      writeCart(getSnapshot().filter((i) => i.id !== id));
      return;
    }
    writeCart(getSnapshot().map((i) => (i.id === id ? { ...i, quantity } : i)));
  }, []);

  const clearCart = useCallback(() => {
    writeCart(EMPTY_CART);
  }, []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalItems,
      totalPrice,
      isCartOpen,
      setIsCartOpen,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
