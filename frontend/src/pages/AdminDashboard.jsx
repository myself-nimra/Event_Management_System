import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI, categoryAPI, eventAPI, venueAPI } from '../services/api';
import '../styles/dashboard.css';

const emptyEvent = {
  title: '',
  description: '',
  image_path: '',
  start_date: '',
  end_date: '',
  status: 'Upcoming',
  category_id: '1',
  venue_id: '1',
  organizer_id: '1',
  total_seats: 100,
  ticket_price: 0,
};

function StatCard({ label, value, tone = 'primary' }) {
  return (
    <div className={`metric-card metric-${tone}`}>
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );
}

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [messages, setMessages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [venues, setVenues] = useState([]);
  const [revenueReport, setRevenueReport] = useState([]);
  const [eventBookingDetails, setEventBookingDetails] = useState(null);
  const [eventBookingView, setEventBookingView] = useState('bookings');
  const [eventBookingLoading, setEventBookingLoading] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [editingEvent, setEditingEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const monthlyRevenue = useMemo(() => stats?.monthly_revenue || [], [stats]);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [
        statsResponse,
        eventsResponse,
        usersResponse,
        bookingsResponse,
        feedbackResponse,
        messagesResponse,
        revenueResponse,
        categoriesResponse,
        venuesResponse,
      ] = await Promise.all([
        adminAPI.getDashboardStats(),
        eventAPI.getEvents({ limit: 50 }),
        adminAPI.getUsers({ limit: 50 }),
        adminAPI.getBookings({ limit: 50 }),
        adminAPI.getFeedback({ limit: 50 }),
        adminAPI.getContactMessages('New'),
        adminAPI.getEventRevenueReport(),
        categoryAPI.getAllCategories(),
        venueAPI.getAllVenues(),
      ]);

      setStats(statsResponse.data.data);
      setEvents(eventsResponse.data.data || []);
      setUsers(usersResponse.data.data?.users || []);
      setBookings(bookingsResponse.data.data?.bookings || []);
      setFeedback(feedbackResponse.data.data?.feedback || []);
      setMessages(messagesResponse.data.data?.messages || []);
      setRevenueReport(revenueResponse.data.data || []);
      setCategories(categoriesResponse.data.data || []);
      setVenues(venuesResponse.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Admin data could not be loaded');
    } finally {
      setLoading(false);
    }
  };

  const handleEventChange = (event) => {
    const { name, value } = event.target;
    setEventForm((previous) => ({ ...previous, [name]: value }));
  };

  const saveEvent = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingEvent) {
        await eventAPI.updateEvent(editingEvent.Event_ID, eventForm);
        setNotice('Event updated successfully');
      } else {
        await eventAPI.createEvent(eventForm);
        setNotice('Event created successfully');
      }
      setEventForm(emptyEvent);
      setEditingEvent(null);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Event could not be saved');
    }
  };

  const startEditEvent = (event) => {
    setEditingEvent(event);
    setEventForm({
      title: event.Title || '',
      description: event.Description || '',
      image_path: event.Image_Path || '',
      start_date: event.Start_Date ? event.Start_Date.slice(0, 16) : '',
      end_date: event.End_Date ? event.End_Date.slice(0, 16) : '',
      status: event.Status || 'Upcoming',
      category_id: event.Category_ID || '1',
      venue_id: event.Venue_ID || '1',
      organizer_id: event.Organizer_ID || '1',
      total_seats: event.Total_Seats || 100,
      ticket_price: 0,
    });
    setActiveTab('events');
  };

  const deleteEvent = async (eventId) => {
    if (!window.confirm('Delete this event?')) return;
    await eventAPI.deleteEvent(eventId);
    await loadAdminData();
  };

  const toggleUser = async (user) => {
    await adminAPI.toggleUserStatus(user.User_ID, !user.Is_Active);
    await loadAdminData();
  };

  const openEventBookings = async (event, view = 'bookings') => {
    setEventBookingLoading(event.Event_ID);
    setEventBookingView(view);
    setError('');
    try {
      const response = await adminAPI.getEventBookingDetails(event.Event_ID);
      setEventBookingDetails(response.data.data);
      setActiveTab('events');
    } catch (err) {
      setError(err.response?.data?.message || 'Event booking details could not be loaded');
    } finally {
      setEventBookingLoading(null);
    }
  };

  const printReport = () => {
    window.print();
  };

  if (loading) {
    return <div className="dashboard-container"><div className="loading-spinner">Loading admin panel...</div></div>;
  }

  const summary = stats?.statistics || {};

  return (
    <div className="dashboard-container professional-shell">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <p>Manage events, bookings, payments, users, reports, feedback, and contact messages.</p>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="tab-bar">
        {['overview', 'events', 'bookings', 'users', 'payments', 'feedback', 'messages'].map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="metrics-grid">
            <StatCard label="Events" value={summary.total_events} />
            <StatCard label="Users" value={summary.total_users} tone="success" />
            <StatCard label="Bookings" value={summary.total_bookings} tone="warning" />
            <StatCard label="Revenue" value={`$${Number(summary.total_revenue || 0).toFixed(2)}`} tone="danger" />
          </div>

          <div className="dashboard-grid">
            <section className="panel">
              <div className="section-header">
                <h2>Revenue Analytics</h2>
                <button className="btn btn-secondary btn-sm" onClick={printReport}>PDF</button>
              </div>
              <div className="bar-chart">
                {monthlyRevenue.length === 0 ? <p>No revenue data yet.</p> : monthlyRevenue.map((item) => {
                  const max = Math.max(...monthlyRevenue.map((row) => Number(row.Revenue || 0)), 1);
                  const height = Math.max(10, (Number(item.Revenue || 0) / max) * 160);
                  return (
                    <div className="bar-item" key={item.Month}>
                      <div className="bar" style={{ height }} title={`$${Number(item.Revenue || 0).toFixed(2)}`} />
                      <span>{item.Month}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="panel">
              <h2>Upcoming Events</h2>
              <div className="compact-list">
                {(stats?.upcoming_events || []).map((event) => (
                  <div key={event.Event_ID}>
                    <strong>{event.Title}</strong>
                    <span>{event.Venue_Name} - {new Date(event.Start_Date).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel">
            <h2>Recent Bookings</h2>
            <DataTable
              columns={['Booking_ID', 'Customer_Name', 'Tickets_Count', 'Total_Amount', 'Payment_Status']}
              rows={stats?.recent_bookings || []}
            />
          </section>
        </>
      )}

      {activeTab === 'events' && (
        <section className="panel">
          <div className="section-header">
            <h2>Event Management</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => { setEditingEvent(null); setEventForm(emptyEvent); }}>
              New Event
            </button>
          </div>
          <form className="management-form" onSubmit={saveEvent}>
            <input name="title" value={eventForm.title} onChange={handleEventChange} placeholder="Event title" required />
            <input name="image_path" value={eventForm.image_path} onChange={handleEventChange} placeholder="Image URL or uploaded path" />
            <textarea name="description" value={eventForm.description} onChange={handleEventChange} placeholder="Description" rows="3" />
            <input name="start_date" type="datetime-local" value={eventForm.start_date} onChange={handleEventChange} required />
            <input name="end_date" type="datetime-local" value={eventForm.end_date} onChange={handleEventChange} />
            <select name="status" value={eventForm.status} onChange={handleEventChange}>
              <option>Upcoming</option>
              <option>Ongoing</option>
              <option>Completed</option>
              <option>Cancelled</option>
            </select>
            <select name="category_id" value={eventForm.category_id} onChange={handleEventChange}>
              {categories.length === 0 ? <option value="">No categories available</option> : categories.map((category) => (
                <option key={category.Category_ID} value={category.Category_ID}>{category.Category_Name}</option>
              ))}
            </select>
            <select name="venue_id" value={eventForm.venue_id} onChange={handleEventChange}>
              {venues.length === 0 ? <option value="">No venues available</option> : venues.map((venue) => (
                <option key={venue.Venue_ID} value={venue.Venue_ID}>{venue.Name} - {venue.City}</option>
              ))}
            </select>
            <select name="organizer_id" value={eventForm.organizer_id} onChange={handleEventChange}>
              {users.filter((user) => user.User_Type === 'Organizer').length === 0 ? <option value="">No organizers available</option> : users.filter((user) => user.User_Type === 'Organizer').map((user) => (
                <option key={user.User_ID} value={user.User_ID}>{user.First_Name} {user.Last_Name || ''} ({user.Email})</option>
              ))}
            </select>
            <input name="total_seats" type="number" min="1" value={eventForm.total_seats} onChange={handleEventChange} placeholder="Total seats" />
            <input name="ticket_price" type="number" min="0" step="0.01" value={eventForm.ticket_price} onChange={handleEventChange} placeholder="Ticket fee" />
            <button className="btn btn-primary" type="submit">{editingEvent ? 'Update Event' : 'Create Event'}</button>
          </form>

          <DataTable
            columns={['Event_ID', 'Title', 'Category_Name', 'Venue_Name', 'Start_Date', 'Status', 'Total_Seats', 'Reserved_Seats', 'Available_Seats']}
            rows={events}
            actions={(event) => (
              <>
                <button className="btn btn-success btn-sm" onClick={() => openEventBookings(event, 'bookings')}>
                  {eventBookingLoading === event.Event_ID ? 'Loading...' : 'See Bookings'}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => openEventBookings(event, 'attendees')}>
                  Attendee Detail
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => startEditEvent(event)}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => deleteEvent(event.Event_ID)}>Delete</button>
              </>
            )}
          />

          {eventBookingDetails?.event && (
            <section className="event-booking-detail">
              <div className="section-header">
                <div>
                  <h2>{eventBookingDetails.event.Title}</h2>
                  <p>Booking summary and attendee records for this event.</p>
                </div>
                <div className="row-actions">
                  <button className={`btn btn-sm ${eventBookingView === 'bookings' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setEventBookingView('bookings')}>
                    Bookings
                  </button>
                  <button className={`btn btn-sm ${eventBookingView === 'attendees' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setEventBookingView('attendees')}>
                    Attendees
                  </button>
                </div>
              </div>

              <div className="metrics-grid event-booking-metrics">
                <StatCard label="Booked Seats" value={eventBookingDetails.event.Booked_Seats} tone="success" />
                <StatCard label="Tickets" value={eventBookingDetails.event.Ticket_Count} tone="warning" />
                <StatCard label="Seats Left" value={eventBookingDetails.event.Seats_Left} />
                <StatCard label="Bookings" value={eventBookingDetails.event.Booking_Count} tone="danger" />
              </div>

              {eventBookingView === 'bookings' ? (
                <DataTable
                  columns={['Booking_ID', 'Attendee_Name', 'Email', 'Phone', 'Tickets_Count', 'Ticket_Types', 'Total_Amount', 'Payment_Status', 'Booking_Date']}
                  rows={eventBookingDetails.bookings || []}
                />
              ) : (
                <DataTable
                  columns={['Attendee_ID', 'Attendee_Name', 'Email', 'Phone', 'Booking_ID', 'Payment_Status', 'Registration_ID', 'Registration_Status', 'Ticket_Type_Name', 'Price']}
                  rows={eventBookingDetails.attendees || []}
                />
              )}
            </section>
          )}
        </section>
      )}

      {activeTab === 'bookings' && (
        <section className="panel">
          <h2>Booking Numbers, Events, and Attendee Information</h2>
          <DataTable columns={['Booking_ID', 'Event_Booking_Numbers', 'Customer_Name', 'Email', 'Phone', 'Attendee_Info', 'Tickets_Count', 'Events', 'Total_Amount', 'Payment_Status']} rows={bookings} />
        </section>
      )}

      {activeTab === 'users' && (
        <section className="panel">
          <h2>User Management</h2>
          <DataTable
            columns={['User_ID', 'First_Name', 'Last_Name', 'Email', 'User_Type', 'Is_Active', 'Last_Login']}
            rows={users}
            actions={(user) => (
              <>
                <button className="btn btn-secondary btn-sm" onClick={() => toggleUser(user)}>
                  {user.Is_Active ? 'Block' : 'Activate'}
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => adminAPI.deleteUser(user.User_ID).then(loadAdminData)}>
                  Delete
                </button>
              </>
            )}
          />
        </section>
      )}

      {activeTab === 'payments' && (
        <section className="panel">
          <div className="section-header">
            <h2>Payment Reports and Refunds</h2>
            <button className="btn btn-secondary btn-sm" onClick={printReport}>Export PDF</button>
          </div>
          <DataTable columns={['Event_ID', 'Title', 'total_bookings', 'total_tickets_sold', 'total_revenue', 'Status']} rows={revenueReport} />
        </section>
      )}

      {activeTab === 'feedback' && (
        <section className="panel">
          <h2>Feedback Management</h2>
          <DataTable columns={['Feedback_ID', 'Event_Title', 'User_Name', 'Rating', 'Comments', 'Submission_Date']} rows={feedback} />
        </section>
      )}

      {activeTab === 'messages' && (
        <section className="panel">
          <h2>Contact Message Management</h2>
          <DataTable columns={['Message_ID', 'Name', 'Email', 'Subject', 'Status', 'Created_At']} rows={messages} />
        </section>
      )}
    </div>
  );
}

function DataTable({ columns, rows, actions }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => <th key={column}>{column.replaceAll('_', ' ')}</th>)}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length + (actions ? 1 : 0)}>No records found.</td></tr>
          ) : rows.map((row, index) => (
            <tr key={row[columns[0]] || index}>
              {columns.map((column) => (
                <td key={column}>{formatCell(row[column])}</td>
              ))}
              {actions && <td className="row-actions">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCell(value) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' && value.includes('T')) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toLocaleString();
  }
  if (typeof value === 'number' && !Number.isInteger(value)) return value.toFixed(2);
  return String(value);
}

export default AdminDashboard;
