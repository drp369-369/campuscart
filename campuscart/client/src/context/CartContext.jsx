import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as cartService from '../services/cartService';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({
    items: [],
    subtotal: 0,
    serviceFeePercent: 2,
    serviceFee: 0,
    totalAmount: 0,
  });
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], subtotal: 0, serviceFeePercent: 2, serviceFee: 0, totalAmount: 0 });
      return;
    }
    try {
      setCartLoading(true);
      const res = await cartService.getCart();
      if (res && res.data) {
        setCart(res.data);
      }
    } catch (err) {
      console.error('Failed to refresh cart:', err);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (listingId) => {
    const res = await cartService.addToCart(listingId);
    await refreshCart();
    return res;
  };

  const removeItem = async (listingId) => {
    const res = await cartService.removeFromCart(listingId);
    await refreshCart();
    return res;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount: cart.items.length,
        cartLoading,
        refreshCart,
        addItem,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
