import React, { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = sessionStorage.getItem('foodsphere_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('foodsphere_cart', JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (food) => {
    const id = food.foodItemId ?? food.id;
    setItems((prev) => {
      const existing = prev.find((i) => i.foodItemId === id);
      if (existing) {
        return prev.map((i) =>
          i.foodItemId === id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          foodItemId: id,
          name: food.name,
          categoryName: food.categoryName || food.category || '',
          price: Number(food.price),
          isVeg: food.isVeg ?? food.is_veg ?? true,
          imageUrl: food.imageUrl || food.image_url || null,
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (foodItemId, delta) => {
    setItems((prev) =>
      prev
        .map((i) => (i.foodItemId === foodItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const setQuantity = (foodItemId, quantity) => {
    const q = Math.max(0, Number(quantity) || 0);
    if (q === 0) {
      removeItem(foodItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.foodItemId === foodItemId ? { ...i, quantity: q } : i))
    );
  };

  const removeItem = (foodItemId) => {
    setItems((prev) => prev.filter((i) => i.foodItemId !== foodItemId));
  };

  const clearCart = () => setItems([]);

  const getItemQuantity = (foodItemId) => {
    return items.find((i) => i.foodItemId === foodItemId)?.quantity || 0;
  };

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        setQuantity,
        removeItem,
        clearCart,
        getItemQuantity,
        totalCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
