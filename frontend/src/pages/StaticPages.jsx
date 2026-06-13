import React, { useEffect, useState } from 'react';
import { publicAPI } from '../services/api';

export function About() {
  return (
    <div className="content-page about-page">
      <section className="about-hero">
        <div>
          <span className="eyebrow dark">About EventXpert</span>
          <h1>Built for smoother event booking from discovery to check-in.</h1>
          <p>
            EventXpert helps attendees find events, reserve tickets, complete payment, and receive booking confirmation while admins keep a clear view of seat capacity, attendee records, payments, and feedback.
          </p>
          <p>
            The system is designed for college events, workshops, conferences, concerts, and community programs where reliable seat tracking and simple management matter.
          </p>
        </div>
        <img src="/images/about-event.svg" alt="Event management dashboard illustration" />
      </section>

      <section className="grid grid-3 about-feature-grid">
        <div className="card">
          <h2>Attendee Booking</h2>
          <p>Visitors can browse events, choose available tickets, enter attendee information, select a payment method, and receive a confirmation record.</p>
        </div>
        <div className="card">
          <h2>Admin Control</h2>
          <p>Admins can create events, monitor booked seats and remaining capacity, review attendee details, and inspect payments from one dashboard.</p>
        </div>
        <div className="card">
          <h2>Operational Clarity</h2>
          <p>Booking history, cancellation handling, contact messages, reviews, and revenue reports keep the platform useful after a ticket is sold.</p>
        </div>
      </section>

      <section className="about-process">
        <h2>How the platform works</h2>
        <div className="grid grid-4">
          <div><strong>1. Publish</strong><span>Admins add event details, venue, category, seats, and ticket price.</span></div>
          <div><strong>2. Discover</strong><span>Attendees browse events by title, category, location, and availability.</span></div>
          <div><strong>3. Book</strong><span>Checkout records attendee details, tickets, payment, and confirmation.</span></div>
          <div><strong>4. Review</strong><span>Admins view bookings, attendee details, remaining seats, and reports.</span></div>
        </div>
      </section>
    </div>
  );
}

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const update = (event) => {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setNotice('');
    setError('');
    try {
      await publicAPI.sendContactMessage(form);
      setNotice('Your message has been sent. Our team will review it soon.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Message could not be sent right now.');
    }
  };

  return (
    <div className="content-page contact-page">
      <section className="contact-hero">
        <span className="eyebrow dark">Contact support</span>
        <h1>Professional help for bookings, payments, events, and admin operations.</h1>
        <p>Send a message with your question and the team can follow up from the admin dashboard. For urgent booking issues, include your event name and booking ID if you have one.</p>
      </section>

      <section className="contact-layout">
        <div className="contact-info">
          <div className="contact-card">
            <h3>Support desk</h3>
            <p><strong>Email:</strong> nimra123@gmail.com</p>
            <p><strong>Phone:</strong> 03045161262</p>
            <p><strong>Location:</strong> Lahore, Pakistan</p>
          </div>
          <div className="contact-card">
            <h3>What we can help with</h3>
            <p>Ticket booking, payment confirmation, refunds, event publishing, attendee details, and dashboard reports.</p>
          </div>
          <div className="contact-card">
            <h3>Response time</h3>
            <p>Most messages are reviewed within one working day. Payment and booking confirmation questions are prioritized.</p>
          </div>
        </div>

        <div className="contact-card">
          <h2>Send a message</h2>
          {notice && <div className="alert alert-success">{notice}</div>}
          {error && <div className="alert alert-error">{error}</div>}
          <form className="contact-form" onSubmit={submit}>
            <input name="name" value={form.name} onChange={update} placeholder="Your name" required />
            <input name="email" type="email" value={form.email} onChange={update} placeholder="Email address" required />
            <input name="subject" value={form.subject} onChange={update} placeholder="Subject" required />
            <input name="phone" value={form.phone} onChange={update} placeholder="Booking ID or phone (optional)" />
            <textarea name="message" value={form.message} onChange={update} placeholder="How can we help?" rows="7" required />
            <button className="btn btn-primary" type="submit">Send Message</button>
          </form>
        </div>
      </section>

      <section className="grid grid-3 contact-metrics">
        <div><strong>Booking support</strong><span>Seat availability, checkout, confirmation, and cancellation questions.</span></div>
        <div><strong>Admin support</strong><span>Event setup, booking reports, attendee records, and payment visibility.</span></div>
        <div><strong>Event support</strong><span>Venue details, category changes, contact messages, and feedback review.</span></div>
      </section>
    </div>
  );
}

export function FAQ() {
  const fallbackFaqs = [
    { FAQ_ID: 1, Question: 'Can attendees book tickets from the dashboard?', Answer: 'Yes. The dashboard lists upcoming events and links directly to booking details and checkout.' },
    { FAQ_ID: 2, Question: 'How does payment confirmation work?', Answer: 'Checkout records the selected payment method, marks the payment completed, and logs a confirmation email record.' },
    { FAQ_ID: 3, Question: 'Can admins see booked and remaining seats?', Answer: 'Yes. Each admin event row has See Bookings and Attendee Detail actions with booked seats, ticket count, and seats left.' },
    { FAQ_ID: 4, Question: 'What happens when a booking is cancelled?', Answer: 'The registration is cancelled, ticket availability is restored, and the refund status is recorded for review.' },
  ];
  const [faqs, setFaqs] = useState(fallbackFaqs);
  const [openId, setOpenId] = useState(1);

  useEffect(() => {
    publicAPI.getFaqs()
      .then((response) => {
        const data = response.data.data;
        if (Array.isArray(data) && data.length > 0) setFaqs(data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="content-page faq-page">
      <span className="eyebrow dark">FAQ</span>
      <h1>Questions about events, tickets, payments, and dashboards.</h1>
      <div className="faq-list">
        {faqs.map((item) => {
          const id = item.FAQ_ID || item.id || item.Question;
          const isOpen = openId === id;
          return (
            <div className="faq-item" key={id}>
              <button className="faq-question" onClick={() => setOpenId(isOpen ? null : id)}>
                <span>{item.Question || item.question}</span>
                <span>{isOpen ? '-' : '+'}</span>
              </button>
              {isOpen && <div className="faq-answer">{item.Answer || item.answer}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Testimonials() {
  const fallbackTestimonials = [
    { Testimonial_ID: 1, Name: 'Ayesha Khan', Position: 'Event Coordinator', Company: 'Campus Society', Rating: 5, Testimonial_Text: 'EventXpert makes bookings and attendee checks much easier to manage.' },
    { Testimonial_ID: 2, Name: 'Hamza Ali', Position: 'Workshop Organizer', Company: 'Tech Club', Rating: 5, Testimonial_Text: 'The admin dashboard gives exactly the booking and seat information we need.' },
    { Testimonial_ID: 3, Name: 'Sara Ahmed', Position: 'Attendee', Company: 'Student', Rating: 4, Testimonial_Text: 'Finding events and completing checkout feels simple and clear.' },
  ];
  const [items, setItems] = useState(fallbackTestimonials);

  useEffect(() => {
    publicAPI.getTestimonials()
      .then((response) => {
        const data = response.data.data;
        if (Array.isArray(data) && data.length > 0) setItems(data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="content-page">
      <span className="eyebrow dark">Testimonials</span>
      <h1>Trusted by attendees, organizers, and admin teams.</h1>
      <div className="grid grid-3 mt-md">
        {items.map((item) => (
          <div className="card" key={item.Testimonial_ID || item.Name}>
            <h2>{item.Name}</h2>
            <p>{item.Position}{item.Company ? `, ${item.Company}` : ''}</p>
            <p>{`${Number(item.Rating || 5)}/5 rating`}</p>
            <p>{item.Testimonial_Text || item.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
