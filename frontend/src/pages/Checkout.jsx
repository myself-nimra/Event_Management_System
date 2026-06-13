/**
 * Checkout Component
 * Handles attendee information collection and transaction checkout
 */

import React, { useState, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { attendeeAPI, bookingAPI } from '../services/api';

function Checkout() {
  const { cart, attendee, setAttendeeInfo, clearCart, calculateTotals } = useCart();
  const { user } = useAuth();
  const [step, setStep] = useState('attendee'); // 'attendee' | 'review' | 'confirm'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [bookingDetails, setBookingDetails] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const formRef = useRef(null);

  const [formData, setFormData] = useState(
    attendee || {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    }
  );

  const totals = calculateTotals();

  /**
   * Handle form input change
   */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /**
   * Validate attendee form
   */
  const validateForm = () => {
    const errors = {};

    if (!formData.first_name.trim()) {
      errors.first_name = 'First name is required';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }

    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    }

    return Object.keys(errors).length === 0 ? null : errors;
  };

  /**
   * Handle step 1: Attendee information
   */
  const handleAttendeeSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const validationErrors = validateForm();

    if (validationErrors) {
      setError('Please fix the errors in the form');
      return;
    }

    setAttendeeInfo(formData);
    setStep('review');
  };

  /**
   * Handle step 2: Review and confirm
   */
  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    try {
      // Step 1: Register attendee
      let attendeeId = attendee?.attendee_id;

      if (!attendeeId) {
        const attendeeResponse = await attendeeAPI.registerAttendee(formData);
        attendeeId = attendeeResponse.data.data.Attendee_ID;
        setAttendeeInfo({
          ...formData,
          attendee_id: attendeeId,
        });
      }

      // Step 2: Prepare checkout data
      const checkoutData = {
        attendee_id: attendeeId,
        tickets: cart.map((item) => ({
          ticket_type_id: item.ticket_type_id,
          quantity: item.quantity,
        })),
        payment_method: paymentMethod,
      };

      // Step 3: Execute transaction checkout
      const checkoutResponse = await bookingAPI.checkout(checkoutData);

      // Success!
      setBookingDetails(checkoutResponse.data.data);
      setSuccess('Booking confirmed successfully!');
      setStep('confirm');
      clearCart();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Checkout failed. Please try again.';
      setError(errorMessage);
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Empty cart state
  if (cart.length === 0 && step === 'attendee') {
    return (
      <div className="checkout">
        <div className="card text-center">
          <h2>Your Cart is Empty</h2>
          <p>Please browse events and add tickets to proceed with checkout.</p>
          <a href="/events" className="btn btn-primary">
            Browse Events
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout">
      <div className="container">
        <h1>Checkout</h1>

        <div className="grid grid-2" style={{ gap: '2rem' }}>
          {/* Main Content */}
          <div>
            {/* Step 1: Attendee Information */}
            {step === 'attendee' && (
              <div className="card">
                <div className="card-header">
                  <h2>Step 1: Attendee Information</h2>
                </div>

                {error && (
                  <div className="alert alert-error" style={{ margin: '1rem' }}>
                    <span>!</span>
                    <span>{error}</span>
                  </div>
                )}

                <form ref={formRef} onSubmit={handleAttendeeSubmit}>
                  <div style={{ padding: '1rem' }}>
                    <div className="form-group">
                      <label htmlFor="first_name">First Name *</label>
                      <input
                        id="first_name"
                        type="text"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleInputChange}
                        placeholder="John"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="last_name">Last Name</label>
                      <input
                        id="last_name"
                        type="text"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleInputChange}
                        placeholder="Doe"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="email">Email *</label>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="john@example.com"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="phone">Phone Number *</label>
                      <input
                        id="phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+1-555-0100"
                      />
                    </div>
                  </div>

                  <div className="card-footer">
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      style={{ width: '100%' }}
                    >
                      Continue to Review
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Step 2: Review Order */}
            {step === 'review' && (
              <div className="card">
                <div className="card-header">
                  <h2>Step 2: Review Your Order</h2>
                </div>

                {error && (
                  <div className="alert alert-error" style={{ margin: '1rem' }}>
                    <span>!</span>
                    <span>{error}</span>
                  </div>
                )}

                <div style={{ padding: '1rem' }}>
                  <h3 style={{ marginBottom: '1rem' }}>Attendee Information</h3>
                  <div
                    style={{
                      backgroundColor: '#f9fafb',
                      padding: '1rem',
                      borderRadius: '0.375rem',
                      marginBottom: '2rem',
                    }}
                  >
                    <p>
                      <strong>Name:</strong> {formData.first_name} {formData.last_name}
                    </p>
                    <p>
                      <strong>Email:</strong> {formData.email}
                    </p>
                    <p>
                      <strong>Phone:</strong> {formData.phone}
                    </p>
                  </div>

                  <h3 style={{ marginBottom: '1rem' }}>Tickets</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {cart.map((item) => (
                      <div
                        key={item.ticket_type_id}
                        className="flex flex-between"
                        style={{
                          padding: '0.75rem',
                          backgroundColor: '#f9fafb',
                          borderRadius: '0.375rem',
                        }}
                      >
                        <span>
                          {item.name} x {item.quantity}
                        </span>
                        <span>${(Number(item.price || 0) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <h3 style={{ margin: '1.5rem 0 1rem' }}>Payment Method</h3>
                  <div className="payment-method-grid">
                    {['Credit Card', 'Debit Card', 'JazzCash', 'EasyPaisa', 'Bank Transfer'].map((method) => (
                      <label key={method} className={`payment-method ${paymentMethod === method ? 'active' : ''}`}>
                        <input
                          type="radio"
                          name="payment_method"
                          value={method}
                          checked={paymentMethod === method}
                          onChange={(event) => setPaymentMethod(event.target.value)}
                        />
                        <span>{method}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="card-footer">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setStep('attendee')}
                  >
                    Back
                  </button>
                  <button
                    className="btn btn-primary btn-lg"
                    onClick={handleCheckout}
                    disabled={loading}
                  >
                    {loading ? 'Processing...' : 'Confirm & Pay'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 'confirm' && bookingDetails && (
              <div className="card">
                <div className="card-header">
                  <h2>Order Confirmed!</h2>
                </div>

                {success && (
                  <div className="alert alert-success" style={{ margin: '1rem' }}>
                    <span>OK</span>
                    <span>{success}</span>
                  </div>
                )}

                <div style={{ padding: '1rem' }}>
                  <div
                    style={{
                      backgroundColor: '#f0fdf4',
                      padding: '1rem',
                      borderRadius: '0.375rem',
                      marginBottom: '1rem',
                      border: '1px solid #86efac',
                    }}
                  >
                    <p>
                      <strong>Booking ID:</strong> #{bookingDetails.booking.Booking_ID}
                    </p>
                    <p>
                      <strong>Status:</strong>{' '}
                      <span className="badge badge-success">
                        {bookingDetails.transaction_summary.registration_status}
                      </span>
                    </p>
                    <p>
                      <strong>Payment Status:</strong>{' '}
                      <span className="badge badge-success">
                        {bookingDetails.transaction_summary.payment_status}
                      </span>
                    </p>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <h4>Order Summary</h4>
                    <p>Registrations: {bookingDetails.transaction_summary.total_registrations}</p>
                    <p>Total Amount: ${Number(bookingDetails.transaction_summary.total_amount || 0).toFixed(2)}</p>
                    <p>Confirmation: email logged{bookingDetails.transaction_summary.confirmation_email ? ` for ${bookingDetails.transaction_summary.confirmation_email}` : ''}</p>
                  </div>

                  <p style={{ fontSize: '0.9rem', color: '#6b7280' }}>
                    A confirmation email has been sent to {formData.email}
                  </p>
                </div>

                <div className="card-footer">
                  <a href="/events" className="btn btn-primary">
                    Browse More Events
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <div className="card">
              <div className="card-header">
                <h3>Order Summary</h3>
              </div>

              <div className="card-body">
                {cart.length === 0 ? (
                  <p style={{ color: '#ef4444' }}>Your cart is empty</p>
                ) : (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {cart.map((item) => (
                        <div
                          key={item.ticket_type_id}
                          className="flex flex-between"
                          style={{ paddingBottom: '0.75rem', borderBottom: '1px solid #e5e7eb' }}
                        >
                          <span>
                            {item.name}
                            <br />
                            <span style={{ fontSize: '0.9rem', color: '#6b7280' }}>
                              Qty: {item.quantity}
                            </span>
                          </span>
                          <span>${(Number(item.price || 0) * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        marginTop: '1rem',
                        paddingTop: '1rem',
                        borderTop: '2px solid #e5e7eb',
                      }}
                    >
                      <div className="flex flex-between" style={{ marginBottom: '0.5rem' }}>
                        <span>Subtotal:</span>
                        <span>${totals.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex flex-between" style={{ marginBottom: '1rem' }}>
                        <span>Tax (10%):</span>
                        <span>${totals.tax.toFixed(2)}</span>
                      </div>
                      <div
                        className="flex flex-between"
                        style={{
                          fontSize: '1.25rem',
                          fontWeight: '700',
                          color: 'var(--primary-color)',
                        }}
                      >
                        <span>Total:</span>
                        <span>${totals.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
