/**
 * Event Browsing Component
 * Displays list of events with filters and ticket selection
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { eventAPI, ticketAPI } from '../services/api';
import { useCart } from '../context/CartContext';

function EventBrowsing() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    city: '',
    category_id: '',
  });
  const [expandedEvent, setExpandedEvent] = useState(null);
  const [ticketQuantities, setTicketQuantities] = useState({});
  const { addToCart } = useCart();

  /**
   * Fetch events on component mount and when filters change
   */
  /**
   * Fetch events from API
   */
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await eventAPI.getEvents(filters);
      setEvents(response.data.data || []);
    } catch (err) {
      setError('Failed to load events. Please try again.');
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  /**
   * Handle filter change
   */
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /**
   * Toggle event details expansion
   */
  const toggleEventDetails = (eventId) => {
    setExpandedEvent(expandedEvent === eventId ? null : eventId);
  };

  /**
   * Handle ticket quantity change
   */
  const handleQuantityChange = (ticketTypeId, value) => {
    setTicketQuantities((prev) => ({
      ...prev,
      [ticketTypeId]: Math.max(0, parseInt(value) || 0),
    }));
  };

  /**
   * Add ticket to cart
   */
  const handleAddToCart = (ticketType) => {
    const quantity = ticketQuantities[ticketType.Ticket_Type_ID] || 1;

    if (quantity > 0) {
      addToCart(ticketType, quantity);
      setTicketQuantities((prev) => ({
        ...prev,
        [ticketType.Ticket_Type_ID]: 0,
      }));
      alert(`Added ${quantity} ticket(s) to cart`);
    }
  };

  /**
   * Format date for display
   */
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  /**
   * Get available tickets count
   */
  const getAvailableTickets = (ticketType) => {
    return Math.max(0, Number(ticketType.Tickets_Available ?? ticketType.Total_Available ?? 0));
  };

  const eventInsights = useMemo(() => {
    const totalSeats = events.reduce((sum, item) => sum + Number(item.Total_Seats || 0), 0);
    const availableSeats = events.reduce((sum, item) => sum + Number(item.Available_Seats || 0), 0);
    const cities = new Set(events.map((item) => item.City).filter(Boolean));
    const nextEvent = [...events].sort((a, b) => new Date(a.Start_Date) - new Date(b.Start_Date))[0];

    return {
      totalEvents: events.length,
      availableSeats,
      bookedSeats: Math.max(totalSeats - availableSeats, 0),
      cityCount: cities.size,
      nextEvent,
    };
  }, [events]);

  return (
    <div className="event-browsing">
      {/* Filters Section */}
      <div className="card mb-md">
        <div className="card-header">
          <h2>Find Events</h2>
        </div>
        <div className="card-body">
          <div className="grid grid-3">
            <div className="form-group">
              <label htmlFor="search">Search by Title</label>
              <input
                id="search"
                type="text"
                name="search"
                placeholder="Event name..."
                value={filters.search}
                onChange={handleFilterChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                id="city"
                type="text"
                name="city"
                placeholder="City name..."
                value={filters.city}
                onChange={handleFilterChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="category_id">Category</label>
              <select
                id="category_id"
                name="category_id"
                value={filters.category_id}
                onChange={handleFilterChange}
              >
                <option value="">All Categories</option>
                <option value="1">Conference</option>
                <option value="2">Workshop</option>
                <option value="3">Webinar</option>
                <option value="4">Concert</option>
                <option value="5">Sports</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {!loading && !error && events.length > 0 && (
        <section className="event-insights">
          <div>
            <span>Live Events</span>
            <strong>{eventInsights.totalEvents}</strong>
          </div>
          <div>
            <span>Seats Available</span>
            <strong>{eventInsights.availableSeats}</strong>
          </div>
          <div>
            <span>Seats Booked</span>
            <strong>{eventInsights.bookedSeats}</strong>
          </div>
          <div>
            <span>Cities</span>
            <strong>{eventInsights.cityCount}</strong>
          </div>
          {eventInsights.nextEvent && (
            <div className="insight-wide">
              <span>Next Event</span>
              <strong>{eventInsights.nextEvent.Title}</strong>
            </div>
          )}
        </section>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex flex-center" style={{ minHeight: '400px' }}>
          <div className="spinner"></div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="alert alert-error">
          <span>!</span>
          <span>{error}</span>
        </div>
      )}

      {/* Events List */}
      {!loading && !error && (
        <>
          <div className="text-center mb-md">
            <p>Found {events.length} event(s)</p>
          </div>

          {events.length === 0 ? (
            <div className="card text-center">
              <p>No events found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-2">
              {events.map((event) => (
                <EventCard
                  key={event.Event_ID}
                  event={event}
                  isExpanded={expandedEvent === event.Event_ID}
                  onToggleExpand={() => toggleEventDetails(event.Event_ID)}
                  onAddToCart={handleAddToCart}
                  ticketQuantities={ticketQuantities}
                  onQuantityChange={handleQuantityChange}
                  formatDate={formatDate}
                  getAvailableTickets={getAvailableTickets}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Event Card Component
 */
function EventCard({
  event,
  isExpanded,
  onToggleExpand,
  onAddToCart,
  ticketQuantities,
  onQuantityChange,
  formatDate,
  getAvailableTickets,
}) {
  const [tickets, setTickets] = useState([]);
  const totalSeats = Number(event.Total_Seats || 0);
  const seatsLeft = Number(event.Available_Seats ?? totalSeats);
  const bookedSeats = Math.max(totalSeats - seatsLeft, 0);
  const bookedPercent = totalSeats > 0 ? Math.min(100, Math.round((bookedSeats / totalSeats) * 100)) : 0;
  const daysLeft = Math.ceil((new Date(event.Start_Date) - new Date()) / (1000 * 60 * 60 * 24));
  const urgencyLabel = seatsLeft <= 0
    ? 'Sold out'
    : seatsLeft <= 10
      ? 'Almost full'
      : daysLeft <= 7
        ? 'This week'
        : 'Open for booking';

  /**
   * Fetch tickets when event is expanded
   */
  const fetchTickets = useCallback(async () => {
    try {
      const response = await ticketAPI.getTicketAvailability(event.Event_ID);
      setTickets(response.data.data || []);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    }
  }, [event.Event_ID]);

  useEffect(() => {
    if (isExpanded && tickets.length === 0) {
      fetchTickets();
    }
  }, [fetchTickets, isExpanded, tickets.length]);

  return (
    <div className="card">
      <div className="card-header">
        <div className="flex flex-between">
          <div>
            <h3>{event.Title}</h3>
            <p style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              {event.Venue_Name} - {event.City}
            </p>
            <span className="badge badge-primary">{event.Category_Name}</span>
          </div>
          <div className="text-right">
            <div style={{ fontSize: '0.9rem', color: '#6b7280' }}>
              Status: <span className="badge badge-success">{event.Status}</span>
            </div>
            <span className={`badge ${seatsLeft <= 10 ? 'badge-warning' : 'badge-success'}`}>{urgencyLabel}</span>
          </div>
        </div>
      </div>

      <div className="card-body">
        {event.Image_Path && (
          <img src={event.Image_Path} alt={event.Title} style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '10px', marginBottom: '1rem' }} />
        )}
        <p className="text-muted">{event.Description}</p>

        <div className="grid grid-2" style={{ gap: '1rem', marginTop: '1rem' }}>
          <div>
            <strong>Start:</strong> {formatDate(event.Start_Date)}
          </div>
          <div>
            <strong>End:</strong> {formatDate(event.End_Date || event.Start_Date)}
          </div>
          <div>
            <strong>Seats left:</strong> {seatsLeft}
          </div>
          <div>
            <strong>Venue:</strong> {event.Venue_Name}
          </div>
          <div>
            <strong>Starts:</strong> {daysLeft <= 0 ? 'Today' : `${daysLeft} day(s)`}
          </div>
          <div>
            <strong>Booked:</strong> {bookedPercent}%
          </div>
        </div>

        <div className="seat-progress" aria-label={`${bookedPercent}% booked`}>
          <span style={{ width: `${bookedPercent}%` }} />
        </div>
      </div>

      {/* Expandable Tickets Section */}
      {isExpanded && (
        <div style={{ borderTop: '1px solid #e5e7eb', padding: '1rem' }}>
          <h4 style={{ marginBottom: '1rem' }}>Available Tickets</h4>

          {tickets.length === 0 ? (
            <p style={{ color: '#ef4444' }}>Ticket setup is being prepared. Open details to refresh availability.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {tickets.map((ticket) => (
                <div
                  key={ticket.Ticket_Type_ID}
                  style={{
                    padding: '0.75rem',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.375rem',
                  }}
                >
                  <div className="flex flex-between">
                    <div>
                      <strong>{ticket.Name}</strong>
                      <p style={{ marginBottom: '0.25rem', fontSize: '0.9rem' }}>
                        ${Number(ticket.Price || 0).toFixed(2)}
                      </p>
                      <p style={{ marginBottom: '0', fontSize: '0.85rem', color: '#6b7280' }}>
                        Available: {getAvailableTickets(ticket)}/{ticket.Total_Available}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        max={getAvailableTickets(ticket)}
                        value={ticketQuantities[ticket.Ticket_Type_ID] || 0}
                        onChange={(e) =>
                          onQuantityChange(ticket.Ticket_Type_ID, e.target.value)
                        }
                        style={{ width: '60px', textAlign: 'center' }}
                      />
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onAddToCart(ticket)}
                        disabled={getAvailableTickets(ticket) === 0}
                      >
                        Add
                      </button>
                      <a className="btn btn-success btn-sm" href="/checkout">
                        Checkout
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card-footer">
        <button
          className="btn btn-secondary"
          onClick={onToggleExpand}
        >
          {isExpanded ? 'Hide Tickets' : 'View Tickets'}
        </button>
        <a className="btn btn-primary" href={`/events/${event.Event_ID}`}>
          Details
        </a>
      </div>
    </div>
  );
}

export default EventBrowsing;
