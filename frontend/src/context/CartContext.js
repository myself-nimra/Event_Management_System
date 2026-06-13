/**
 * Cart Context
 * Global state management for shopping cart and checkout
 */

import React, { createContext, useContext, useState, useCallback } from 'react';

// Create context
const CartContext = createContext(null);

/**
 * Cart Provider Component
 * Wraps the app and provides cart state to all children
 */
export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [attendee, setAttendee] = useState(null);

  /**
   * Add item to cart
   * @param {object} ticketType - Ticket type details
   * @param {number} quantity - Number of tickets to add
   */
  const addToCart = useCallback((ticketType, quantity) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (item) => item.ticket_type_id === ticketType.Ticket_Type_ID
      );

      if (existingItem) {
        // Update quantity if item already in cart
        return prevCart.map((item) =>
          item.ticket_type_id === ticketType.Ticket_Type_ID
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      // Add new item to cart
      return [
        ...prevCart,
        {
          ticket_type_id: ticketType.Ticket_Type_ID,
          event_id: ticketType.Event_ID,
          name: ticketType.Name,
          price: ticketType.Price,
          quantity,
        },
      ];
    });
  }, []);

  /**
   * Remove item from cart
   * @param {number} ticketTypeId - Ticket Type ID to remove
   */
  const removeFromCart = useCallback((ticketTypeId) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.ticket_type_id !== ticketTypeId)
    );
  }, []);

  /**
   * Update item quantity
   * @param {number} ticketTypeId - Ticket Type ID
   * @param {number} newQuantity - New quantity
   */
  const updateQuantity = useCallback((ticketTypeId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(ticketTypeId);
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) =>
        item.ticket_type_id === ticketTypeId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  }, [removeFromCart]);

  /**
   * Clear entire cart
   */
  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  /**
   * Set attendee information
   * @param {object} attendeeData - Attendee details
   */
  const setAttendeeInfo = useCallback((attendeeData) => {
    setAttendee(attendeeData);
  }, []);

  /**
   * Calculate cart totals
   */
  const calculateTotals = useCallback(() => {
    const subtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0);
    const tax = subtotal * 0.1; // 10% tax
    const total = subtotal + tax;

    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      itemCount: cart.length,
      ticketCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    };
  }, [cart]);

  // Context value
  const value = {
    cart,
    attendee,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    setAttendeeInfo,
    calculateTotals,
    isCartEmpty: cart.length === 0,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

/**
 * Hook to use cart context
 * @returns {object} Cart context value
 */
export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }

  return context;
}

export default CartContext;
