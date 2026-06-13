import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventAPI, ticketAPI, userAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import '../styles/dashboard.css';

function UserDashboard() {
  const { user } = useAuth();
  const { addToCart, calculateTotals } = useCart();
  const [dashboard, setDashboard] = useState(null);
  const [cancelReason, setCancelReason] = useState({});
  const [events, setEvents] = useState([]);
  const [ticketMap, setTicketMap] = useState({});
  const [quantities, setQuantities] = useState({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [dashboardResponse, eventsResponse] = await Promise.all([
        userAPI.getDashboard(),
        eventAPI.getEvents({ limit: 100, status: 'Upcoming' }),
      ]);
      setDashboard(dashboardResponse.data.data);
      const loadedEvents = eventsResponse.data.data || [];
      setEvents(loadedEvents);

      const ticketResults = await Promise.all(
        loadedEvents.map((item) => (
          ticketAPI.getTicketAvailability(item.Event_ID)
            .then((response) => [item.Event_ID, response.data.data || []])
            .catch(() => [item.Event_ID, []])
        ))
      );
      setTicketMap(Object.fromEntries(ticketResults));
    } catch (err) {
      setError(err.response?.data?.message || 'Dashboard could not be loaded');
    }
  };

  const addDashboardTicket = (ticket) => {
    const available = Number(ticket.Tickets_Available ?? ticket.Total_Available ?? 0);
    const quantity = Math.min(Math.max(Number(quantities[ticket.Ticket_Type_ID] || 1), 1), available);
    if (available <= 0) {
      setError('No tickets are available for this event right now.');
      return;
    }
    addToCart(ticket, quantity);
    setNotice(`${quantity} ticket(s) added to your cart. You can checkout now.`);
  };

  const cancelBooking = async (bookingId) => {
    const reason = cancelReason[bookingId] || '';
    if (reason.trim().length < 5) {
      setError('Please add a cancellation reason before submitting.');
      return;
    }
    await userAPI.cancelBooking(bookingId, reason);
    setNotice('Cancellation submitted. Refund is pending review.');
    setCancelReason((previous) => ({ ...previous, [bookingId]: '' }));
    await loadDashboard();
  };

  const totals = dashboard?.totals || {};
  const cartTotals = calculateTotals();

  return (
    <div className="dashboard-container professional-shell">
      <div className="dashboard-header">
        <h1>Welcome{user?.first_name ? `, ${user.first_name}` : ''}</h1>
        <p>Book upcoming events, complete payment, and manage your confirmed bookings.</p>
        {cartTotals.ticketCount > 0 && (
          <Link className="btn btn-success" to="/checkout">
            Checkout and Pay for {cartTotals.ticketCount} Ticket(s)
          </Link>
        )}
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="metrics-grid">
        <div className="metric-card"><span>Bookings</span><strong>{totals.bookings || 0}</strong></div>
        <div className="metric-card metric-success"><span>Tickets</span><strong>{totals.tickets || 0}</strong></div>
        <div className="metric-card metric-warning"><span>Paid</span><strong>${Number(totals.paid || 0).toFixed(2)}</strong></div>
        <div className="metric-card metric-danger"><span>Cancellations</span><strong>{totals.cancellations || 0}</strong></div>
      </div>

      <section className="panel">
        <div className="section-header">
          <h2>Book Tickets</h2>
          <Link className="btn btn-secondary btn-sm" to="/events">Open Events Page</Link>
        </div>
        <div className="dashboard-event-grid">
          {events.length === 0 ? <p>No events available yet.</p> : events.map((item) => {
            const seatsLeft = Number(item.Available_Seats ?? 0);
            const tickets = ticketMap[item.Event_ID] || [];
            const availableTickets = tickets.filter((ticket) => Number(ticket.Tickets_Available ?? ticket.Total_Available ?? 0) > 0);
            return (
              <article className="mini-event-card" key={item.Event_ID}>
                {item.Image_Path && <img src={item.Image_Path} alt={item.Title} />}
                <div>
                  <span className={`badge ${seatsLeft > 0 ? 'badge-success' : 'badge-danger'}`}>
                    {seatsLeft > 0 ? `${seatsLeft} seats left` : 'Ticket check required'}
                  </span>
                  <h3>{item.Title}</h3>
                  <p>{item.Venue_Name}, {item.City}</p>
                  <p>{new Date(item.Start_Date).toLocaleString()}</p>
                  {availableTickets.length === 0 ? (
                    <div className="dashboard-ticket-picker">
                      <p>Ticket setup is loading. Open details if it does not appear.</p>
                      <Link className="btn btn-secondary btn-sm" to={`/events/${item.Event_ID}`}>View Details</Link>
                    </div>
                  ) : (
                    <div className="dashboard-ticket-picker">
                      {availableTickets.slice(0, 2).map((ticket) => {
                        const available = Number(ticket.Tickets_Available ?? ticket.Total_Available ?? 0);
                        return (
                          <div className="dashboard-ticket-row" key={ticket.Ticket_Type_ID}>
                            <div>
                              <strong>{ticket.Name}</strong>
                              <span>${Number(ticket.Price || 0).toFixed(2)} - {available} available</span>
                            </div>
                            <input
                              type="number"
                              min="1"
                              max={available}
                              value={quantities[ticket.Ticket_Type_ID] || 1}
                              onChange={(event) => setQuantities({
                                ...quantities,
                                [ticket.Ticket_Type_ID]: event.target.value,
                              })}
                            />
                            <button className="btn btn-primary btn-sm" onClick={() => addDashboardTicket(ticket)}>
                              Add
                            </button>
                          </div>
                        );
                      })}
                      <Link className="btn btn-success btn-sm" to="/checkout">Checkout</Link>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Booking History and Tickets</h2>
        <div className="booking-list">
          {(dashboard?.bookings || []).length === 0 ? <p>No bookings found.</p> : dashboard.bookings.map((booking) => (
            <article key={booking.Booking_ID} className="booking-row">
              <div>
                <strong>Booking #{booking.Booking_ID}</strong>
                <span>{booking.Event_Titles || 'Event'} - {new Date(booking.Booking_Date).toLocaleString()}</span>
                <span>{booking.Ticket_Types || 'Tickets'} - {booking.Tickets_Count} ticket(s) - ${Number(booking.Total_Amount || 0).toFixed(2)} - {booking.Payment_Status}</span>
              </div>
              {booking.Payment_Status !== 'Refunded' && (
                <div className="cancel-box">
                  <input
                    value={cancelReason[booking.Booking_ID] || ''}
                    onChange={(event) => setCancelReason({ ...cancelReason, [booking.Booking_ID]: event.target.value })}
                    placeholder="Cancellation reason"
                  />
                  <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(booking.Booking_ID)}>
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Payment Summary</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Payment</th><th>Booking</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {(dashboard?.payments || []).map((payment) => (
                <tr key={payment.Payment_ID}>
                  <td>#{payment.Payment_ID}</td>
                  <td>#{payment.Booking_ID}</td>
                  <td>${Number(payment.Amount || 0).toFixed(2)}</td>
                  <td>{payment.Payment_Method}</td>
                  <td>{payment.Payment_Status}</td>
                  <td>{new Date(payment.Payment_Date).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default UserDashboard;
