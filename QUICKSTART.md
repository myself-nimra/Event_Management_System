# Quick Start Guide

Get the Event Management System running in 10 minutes!

## Step 1: Database Setup (2 minutes)

Open MySQL and run:

```bash
mysql -u root -p
```

Enter password: `root`

Then execute:

```sql
USE event_management;
SOURCE e:\projects\event_management\database\schema.sql;
```

Or paste the contents of `database/schema.sql` directly.

**Verify**: 
```sql
SHOW TABLES;
```
Should show 16 tables.

---

## Step 2: Start Backend (3 minutes)

```bash
# Terminal 1
cd e:\projects\event_management
npm install
npm run dev
```

Expected output:
```
✅ Database connection successful
✅ Server is running on http://127.0.0.1:5000
✅ Health check: http://127.0.0.1:5000/health
```

Test: Open http://localhost:5000/health in browser - should return JSON

---

## Step 3: Start Frontend (3 minutes)

```bash
# Terminal 2
cd e:\projects\event_management\frontend
npm install
npm start
```

Your browser should automatically open http://localhost:3000

---

## Step 4: Test the System (2 minutes)

### Insert Sample Data

Open MySQL and run:

```sql
USE event_management;

-- Organizer
INSERT INTO Organizer (Name, Email) 
VALUES ('TechCorp', 'tech@example.com');

-- Category
INSERT INTO Event_Category (Category_Name) 
VALUES ('Conference');

-- Venue
INSERT INTO Venue (Name, Address, City, Max_Capacity) 
VALUES ('Convention Center', '123 Main St', 'New York', 5000);

-- Event
INSERT INTO Event (Title, Start_Date, Category_ID, Venue_ID, Organizer_ID, Status) 
VALUES ('Tech Summit 2026', '2026-07-15 09:00:00', 1, 1, 1, 'Upcoming');

-- Ticket Types
INSERT INTO Ticket_Type (Event_ID, Name, Price, Total_Available) 
VALUES 
(1, 'Basic', 99.99, 100),
(1, 'Premium', 199.99, 50);

-- Attendee
INSERT INTO Attendee (First_Name, Last_Name, Email, Phone) 
VALUES ('John', 'Doe', 'john@test.com', '555-0100');
```

### Try the UI

1. Go to http://localhost:3000
2. Click "Browse Events"
3. You should see your created event
4. Click "View Tickets"
5. Add tickets to cart
6. Click "Checkout"
7. Fill attendee info and complete checkout

### Test API Directly

```bash
curl -X POST http://localhost:5000/api/v1/bookings/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "attendee_id": 1,
    "tickets": [
      {"ticket_type_id": 1, "quantity": 2}
    ],
    "payment_method": "Credit Card"
  }'
```

Expected: Returns booking ID with registration details

---

## Common Commands

### Backend
```bash
npm run dev          # Development mode with auto-reload
npm start            # Production mode
npm test             # Run tests (when added)
```

### Frontend
```bash
npm start            # Development server
npm build            # Production build
npm test             # Run tests
```

### Database
```bash
# Connect to MySQL
mysql -u root -p event_management

# Show all tables
SHOW TABLES;

# Check bookings
SELECT * FROM Booking;
SELECT * FROM Registration;
SELECT * FROM Payment;

# Check ticket inventory
SELECT * FROM Ticket_Type;
```

---

## File Structure Checklist

After setup, you should have:

```
✅ database/schema.sql                    - Database schema
✅ src/server.js                          - Backend entry point
✅ src/database/db.js                     - Database connection pool
✅ src/models/                            - Data models
✅ src/controllers/BookingCheckoutController.js  - Transaction logic
✅ src/routes/bookings.js                 - API routes
✅ frontend/src/App.jsx                   - React app
✅ frontend/src/pages/                    - React pages
✅ frontend/src/context/CartContext.js    - Global state
✅ .env                                   - Configuration
✅ package.json                           - Dependencies
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| MySQL connection error | Check credentials in `.env` |
| Port 5000 in use | Change `SERVER_PORT` in `.env` |
| Port 3000 in use | Kill process or wait, React will use 3001 |
| CORS error | Ensure backend is running on port 5000 |
| No events shown | Insert sample data using SQL above |
| Checkout fails | Check backend logs in terminal |

---

## Next Steps

1. **Add More Events**: Insert more data into database
2. **Test Concurrency**: Open multiple browsers and try simultaneous checkout
3. **Add Payment Gateway**: Integrate Stripe or PayPal
4. **Add Authentication**: Implement JWT-based login
5. **Add More Routes**: Implement other API endpoints for organizers
6. **Deploy**: Push to production server

---

## Documentation

- Full README: [README.md](README.md)
- Database Schema: [database/schema.sql](database/schema.sql)
- API Documentation: [API Docs](#api-documentation) in README.md
- Code Comments: Check individual files for detailed comments

---

**You're all set! Happy coding! 🚀**
