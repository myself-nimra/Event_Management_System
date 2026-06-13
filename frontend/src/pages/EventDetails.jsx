import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { eventAPI, feedbackAPI, ticketAPI } from '../services/api';
import { useCart } from '../context/CartContext';

function EventDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    async function loadDetails() {
      setLoading(true);
      setError('');
      try {
        const eventResponse = await eventAPI.getEventById(id);
        const eventData = eventResponse.data.data;
        setEvent(eventData);
        setTickets(eventData.tickets || []);

        const [ticketResponse, feedbackResponse] = await Promise.all([
          ticketAPI.getTicketAvailability(id).catch(() => ({ data: { data: eventData.tickets || [] } })),
          feedbackAPI.getEventFeedback(id).catch(() => ({ data: { data: [] } })),
        ]);
        setTickets(ticketResponse.data.data || eventData.tickets || []);
        const feedbackData = feedbackResponse.data.data;
        setReviews(Array.isArray(feedbackData) ? feedbackData : (feedbackData?.feedbacks || []));
      } catch (err) {
        setError(err.response?.data?.message || 'Event details could not be loaded.');
      } finally {
        setLoading(false);
      }
    }
    loadDetails();
  }, [id]);

  if (loading) return <div className="flex flex-center" style={{ minHeight: 300 }}><div className="spinner" /></div>;
  if (error) return <div className="detail-layout"><div className="alert alert-error">{error}</div><Link className="btn btn-secondary" to="/events">Back to Events</Link></div>;
  if (!event) return <div className="card">Event not found.</div>;

  return (
    <div className="detail-layout">
      <section className="event-hero">
        {event.Image_Path && <img src={event.Image_Path} alt={event.Title} />}
        <div>
          <span className="badge badge-primary">{event.Category_Name}</span>
          <h1>{event.Title}</h1>
          <p>{event.Description}</p>
          <div className="detail-meta">
            <span>{new Date(event.Start_Date).toLocaleString()}</span>
            <span>{event.Venue_Name}, {event.City}</span>
            <span>{event.Available_Seats ?? 0} seats remaining</span>
            <span>Status: {event.Status}</span>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <h2>Tickets</h2>
          {notice && <div className="alert alert-success">{notice}</div>}
          {tickets.length === 0 && (
            <div className="alert alert-warning">Ticket setup is being prepared for this event. Please check again shortly.</div>
          )}
          {tickets.map((ticket) => {
            const available = Number(ticket.Tickets_Available ?? ticket.Total_Available ?? 0);
            return (
            <div className="ticket-row" key={ticket.Ticket_Type_ID}>
              <div>
                <strong>{ticket.Name}</strong>
                <span>${Number(ticket.Price || 0).toFixed(2)}</span>
                <span>{available} ticket(s) available</span>
              </div>
              <input
                type="number"
                min="1"
                max={available}
                value={quantity[ticket.Ticket_Type_ID] || 1}
                onChange={(event) => setQuantity({ ...quantity, [ticket.Ticket_Type_ID]: Number(event.target.value) })}
                disabled={available === 0}
              />
              <button
                className="btn btn-primary btn-sm"
                disabled={available === 0}
                onClick={() => {
                  const safeQuantity = Math.min(quantity[ticket.Ticket_Type_ID] || 1, available);
                  addToCart(ticket, safeQuantity);
                  setNotice(`${safeQuantity} ticket(s) added to cart. You can checkout now.`);
                }}
              >
                Add
              </button>
            </div>
          );})}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <Link to="/checkout" className="btn btn-success w-full">Book Now</Link>
            <Link to="/events" className="btn btn-secondary w-full">Back to Events</Link>
          </div>
        </section>

        <section className="panel">
          <h2>Reviews</h2>
          <div className="compact-list">
            {reviews.length === 0 ? <p>No reviews yet.</p> : reviews.map((review) => (
              <div key={review.Feedback_ID}>
                <strong>{review.Rating}/5</strong>
                <span>{review.Comments}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default EventDetails;
