import React from 'react';
import { BrowserRouter as Router, Link, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminDashboard from './pages/AdminDashboard';
import Checkout from './pages/Checkout';
import EventBrowsing from './pages/EventBrowsing';
import EventDetails from './pages/EventDetails';
import Login from './pages/Login';
import Signup from './pages/Signup';
import UserDashboard from './pages/UserDashboard';
import OrganizerDashboard from './pages/OrganizerDashboard';
import { About, Contact, FAQ, Testimonials } from './pages/StaticPages';
import { ForgotPassword, ResetPassword } from './pages/PasswordReset';
import './styles/global.css';
import './styles/auth.css';

function Navbar() {
  const { calculateTotals } = useCart();
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const totals = calculateTotals();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container container">
        <Link to="/" className="navbar-brand">EventXpert</Link>
        <ul className="navbar-nav">
          <li><Link to="/events">Events</Link></li>
          <li><Link to="/about">About</Link></li>
          <li><Link to="/faq">FAQ</Link></li>
          <li><Link to="/contact">Contact</Link></li>
          <li>
            <Link to="/checkout">Cart {totals.ticketCount > 0 && <span className="nav-count">{totals.ticketCount}</span>}</Link>
          </li>
          {isAuthenticated ? (
            <>
              <li>
            <Link to={
              user?.user_type === 'Admin' ? '/admin' :
              user?.user_type === 'Organizer' ? '/organizer' : '/dashboard'
            }>Dashboard</Link>
          </li>
              <li><button className="nav-button" onClick={handleLogout}>Logout</button></li>
            </>
          ) : (
            <>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/signup" className="nav-cta">Sign Up</Link></li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}

function Home() {
  const heroImages = [
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1800&q=85',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1800&q=85',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1800&q=85',
  ];

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-slider" aria-hidden="true">
          {heroImages.map((image) => <span key={image} style={{ backgroundImage: `url(${image})` }} />)}
        </div>
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">Event Management System</span>
            <h1>EventXpert</h1>
            <p>Discover professional events, reserve seats with a complete attendee booking process, manage refunds, and give admins the booking visibility they need.</p>
          </div>
        </div>
      </section>

      <section className="container feature-band">
        <div>
          <strong>Smart booking</strong>
          <span>Seat availability, ticket selection, checkout, and cancellation workflows.</span>
        </div>
        <div>
          <strong>Admin analytics</strong>
          <span>Revenue charts, reports, users, bookings, feedback, and contact messages.</span>
        </div>
        <div>
          <strong>Secure access</strong>
          <span>JWT authentication, role authorization, bcrypt, validation, and prepared queries.</span>
        </div>
      </section>

      <section className="container home-highlights">
        <div className="card">
          <h2>Why EventXpert</h2>
          <p>Designed for students and event teams who want a polished booking system with dashboards, ticketing, reports, and attendee management in one place.</p>
        </div>
        <div className="card">
          <h2>For attendees</h2>
          <p>View events, reserve seats, receive confirmations, and cancel bookings with clear reasons and notices.</p>
        </div>
        <div className="card">
          <h2>For organizers & admins</h2>
          <p>Create events, manage schedules, review attendee information, and oversee bookings from a modern dashboard.</p>
        </div>
      </section>

      <section className="home-showcase">
        <div className="container showcase-grid">
          <div>
            <span className="eyebrow dark">Built for event operations</span>
            <h2>Bookings, seats, payments, cancellations, and reports in one clean system.</h2>
            <p>Attendees can find events and manage their history. Admins can inspect booking numbers, attendee details, payment totals, and event capacity from the dashboard.</p>
          </div>
          <div className="showcase-media">
            <img src="https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=85" alt="Professional conference audience" />
          </div>
        </div>
      </section>
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <h4>EventXpert</h4>
          <p>A complete event management platform for discovering events, booking seats, handling cancellations, and reviewing admin reports.</p>
        </div>
        <div>
          <h4>Pages</h4>
          <Link to="/events">Events</Link>
          <Link to="/about">About</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/testimonials">Testimonials</Link>
          <Link to="/contact">Contact</Link>
        </div>
        <div>
          <h4>Services</h4>
          <p>Event booking</p>
          <p>Seat management</p>
          <p>Refund tracking</p>
          <p>Admin analytics</p>
        </div>
        <div>
          <h4>Support</h4>
          <p>nimra123@gmail.com</p>
          <p>03045161262</p>
          <p>Lahore, Pakistan</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>EventXpert event management system</span>
        <span>Professional booking, attendee, and refund workflows</span>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <div className="card text-center">
      <h2>Page Not Found</h2>
      <p>The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">Go Home</Link>
    </div>
  );
}

function AppContent() {
  return (
    <Router>
      <div className="app-shell">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<EventBrowsing />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/testimonials" element={<Testimonials />} />
            <Route
              path="/dashboard"
              element={<ProtectedRoute><UserDashboard /></ProtectedRoute>}
            />
            <Route
              path="/organizer"
              element={<ProtectedRoute roles={['Organizer']}><OrganizerDashboard /></ProtectedRoute>}
            />
            <Route
              path="/admin"
              element={<ProtectedRoute roles={['Admin']}><AdminDashboard /></ProtectedRoute>}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
