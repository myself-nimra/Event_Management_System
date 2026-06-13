import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { categoryAPI, eventAPI, venueAPI } from '../services/api';
import '../styles/dashboard.css';

const OrganizerDashboard = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    end_date: '',
    category_id: '1',
    venue_id: '1',
  });

  useEffect(() => {
    loadOrganizerEvents();
    loadReferenceData();
  }, [user]);

  const loadOrganizerEvents = async () => {
    try {
      const response = await eventAPI.getEvents();
      setEvents(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events');
    }
  };

  const loadReferenceData = async () => {
    try {
      const [categoriesResponse, venuesResponse] = await Promise.all([
        categoryAPI.getAllCategories(),
        venueAPI.getAllVenues(),
      ]);
      const nextCategories = categoriesResponse.data.data || [];
      const nextVenues = venuesResponse.data.data || [];
      setCategories(nextCategories);
      setVenues(nextVenues);

      setFormData((prev) => ({
        ...prev,
        category_id: prev.category_id || String(nextCategories[0]?.Category_ID || ''),
        venue_id: prev.venue_id || String(nextVenues[0]?.Venue_ID || ''),
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load event options');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingEvent) {
        await eventAPI.updateEvent(editingEvent.Event_ID, formData);
      } else {
        await eventAPI.createEvent(formData);
      }
      setFormData({
        title: '',
        description: '',
        start_date: '',
        end_date: '',
        category_id: '1',
        venue_id: '1',
      });
      setEditingEvent(null);
      setShowForm(false);
      loadOrganizerEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event');
    }
  };

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setFormData({
      title: event.Title,
      description: event.Description,
      start_date: event.Start_Date,
      end_date: event.End_Date,
      category_id: event.Category_ID,
      venue_id: event.Venue_ID,
    });
    setShowForm(true);
  };

  const handleDeleteEvent = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await eventAPI.deleteEvent(eventId);
        loadOrganizerEvents();
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete event');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingEvent(null);
    setFormData({
      title: '',
      description: '',
      start_date: '',
      end_date: '',
      category_id: '1',
      venue_id: '1',
    });
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Organizer Dashboard</h1>
        <p>Welcome, {user?.name}</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="dashboard-content">
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Your Events</h2>
            <button
              className="btn btn-primary"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? 'Cancel' : '+ Create Event'}
            </button>
          </div>

          {showForm && (
            <div className="event-form-card">
              <h3>{editingEvent ? 'Edit Event' : 'Create New Event'}</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="title">Event Title</label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter event title"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter event description"
                    rows="4"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="start_date">Start Date</label>
                    <input
                      type="datetime-local"
                      id="start_date"
                      name="start_date"
                      value={formData.start_date}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="end_date">End Date</label>
                    <input
                      type="datetime-local"
                      id="end_date"
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="category_id">Category</label>
                    <select
                      id="category_id"
                      name="category_id"
                      value={formData.category_id}
                      onChange={handleInputChange}
                    >
                      {categories.length === 0 ? (
                        <option value="">No categories available</option>
                      ) : categories.map((category) => (
                        <option key={category.Category_ID} value={category.Category_ID}>
                          {category.Category_Name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="venue_id">Venue</label>
                    <select
                      id="venue_id"
                      name="venue_id"
                      value={formData.venue_id}
                      onChange={handleInputChange}
                    >
                      {venues.length === 0 ? (
                        <option value="">No venues available</option>
                      ) : venues.map((venue) => (
                        <option key={venue.Venue_ID} value={venue.Venue_ID}>
                          {venue.Name} - {venue.City}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">
                    {editingEvent ? 'Update Event' : 'Create Event'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="events-grid">
            {events.length === 0 ? (
              <div className="no-events">
                <p>No events yet. Create your first event!</p>
              </div>
            ) : (
              events.map(event => (
                <div key={event.Event_ID} className="event-card dashboard-event">
                  <h3>{event.Title}</h3>
                  <p className="event-date">
                    📅 {new Date(event.Start_Date).toLocaleDateString()}
                  </p>
                  <p className="event-status">
                    Status: <span className={`status-${event.Status.toLowerCase()}`}>{event.Status}</span>
                  </p>
                  <p className="event-venue">📍 {event.Venue_Name || 'TBD'}</p>
                  <div className="event-stats">
                    <span>Category: {event.Category_Name}</span>
                  </div>
                  <div className="event-actions">
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleEditEvent(event)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteEvent(event.Event_ID)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;
