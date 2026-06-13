-- =============================================================================
-- Event Management System - MySQL Database Schema
-- Database: event_management
-- =============================================================================

-- Drop tables in reverse dependency order (if they exist)
DROP TABLE IF EXISTS Feedback;
DROP TABLE IF EXISTS Event_Sponsor;
DROP TABLE IF EXISTS Sponsor;
DROP TABLE IF EXISTS Payment;
DROP TABLE IF EXISTS Registration;
DROP TABLE IF EXISTS Booking;
DROP TABLE IF EXISTS Ticket_Type;
DROP TABLE IF EXISTS Session_Speaker;
DROP TABLE IF EXISTS Session_or_Schedule;
DROP TABLE IF EXISTS Speaker_or_Performer;
DROP TABLE IF EXISTS Event;
DROP TABLE IF EXISTS Room_or_Hall;
DROP TABLE IF EXISTS Venue;
DROP TABLE IF EXISTS Event_Category;
DROP TABLE IF EXISTS Organizer;
DROP TABLE IF EXISTS Attendee;

-- =============================================================================
-- BASE TABLES (No dependencies)
-- =============================================================================

-- 1. Organizer Table
CREATE TABLE Organizer (
    Organizer_ID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    Phone VARCHAR(20),
    Website VARCHAR(150),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Event Category Table
CREATE TABLE Event_Category (
    Category_ID INT PRIMARY KEY AUTO_INCREMENT,
    Category_Name VARCHAR(50) NOT NULL UNIQUE,
    Description VARCHAR(250),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category_name (Category_Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Venue Table
CREATE TABLE Venue (
    Venue_ID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Address VARCHAR(200),
    City VARCHAR(50),
    Contact_Number VARCHAR(20),
    Max_Capacity INT,
    Venue_Type VARCHAR(20) DEFAULT 'Physical',
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_city (City),
    INDEX idx_venue_type (Venue_Type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Attendee Table
CREATE TABLE Attendee (
    Attendee_ID INT PRIMARY KEY AUTO_INCREMENT,
    First_Name VARCHAR(50) NOT NULL,
    Last_Name VARCHAR(50),
    Email VARCHAR(100) UNIQUE NOT NULL,
    Phone VARCHAR(20),
    Registration_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (Email),
    INDEX idx_registration_date (Registration_Date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Speaker or Performer Table
CREATE TABLE Speaker_or_Performer (
    Speaker_ID INT PRIMARY KEY AUTO_INCREMENT,
    First_Name VARCHAR(50) NOT NULL,
    Last_Name VARCHAR(50),
    Bio TEXT,
    Email VARCHAR(100) UNIQUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (Email),
    INDEX idx_full_name (First_Name, Last_Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Sponsor Table
CREATE TABLE Sponsor (
    Sponsor_ID INT PRIMARY KEY AUTO_INCREMENT,
    Company_Name VARCHAR(100) NOT NULL,
    Contact_Person VARCHAR(100),
    Email VARCHAR(100),
    Contribution_Amount DECIMAL(12,2),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_company_name (Company_Name),
    INDEX idx_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- DEPENDENT TABLES (Level 1 - depend on base tables)
-- =============================================================================

-- 7. Room or Hall Table (depends on Venue)
CREATE TABLE Room_or_Hall (
    Room_ID INT PRIMARY KEY AUTO_INCREMENT,
    Venue_ID INT NOT NULL,
    Room_Name VARCHAR(50) NOT NULL,
    Capacity INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Venue_ID) REFERENCES Venue(Venue_ID) ON DELETE CASCADE,
    INDEX idx_venue_id (Venue_ID),
    UNIQUE KEY uk_venue_room (Venue_ID, Room_Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Event Table (depends on Category, Venue, Organizer)
CREATE TABLE Event (
    Event_ID INT PRIMARY KEY AUTO_INCREMENT,
    Title VARCHAR(150) NOT NULL,
    Description TEXT,
    Start_Date DATETIME NOT NULL,
    End_Date DATETIME,
    Status VARCHAR(20) DEFAULT 'Upcoming',
    Category_ID INT NOT NULL,
    Venue_ID INT NOT NULL,
    Organizer_ID INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Category_ID) REFERENCES Event_Category(Category_ID) ON DELETE RESTRICT,
    FOREIGN KEY (Venue_ID) REFERENCES Venue(Venue_ID) ON DELETE RESTRICT,
    FOREIGN KEY (Organizer_ID) REFERENCES Organizer(Organizer_ID) ON DELETE RESTRICT,
    INDEX idx_start_date (Start_Date),
    INDEX idx_status (Status),
    INDEX idx_category_id (Category_ID),
    INDEX idx_venue_id (Venue_ID),
    INDEX idx_organizer_id (Organizer_ID),
    INDEX idx_title (Title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Session or Schedule Table (depends on Event, Room_or_Hall)
CREATE TABLE Session_or_Schedule (
    Session_ID INT PRIMARY KEY AUTO_INCREMENT,
    Event_ID INT NOT NULL,
    Title VARCHAR(150) NOT NULL,
    Start_Time DATETIME,
    End_Time DATETIME,
    Room_ID INT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    FOREIGN KEY (Room_ID) REFERENCES Room_or_Hall(Room_ID) ON DELETE SET NULL,
    INDEX idx_event_id (Event_ID),
    INDEX idx_start_time (Start_Time),
    INDEX idx_room_id (Room_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Session Speaker Table (composite key, depends on Session_or_Schedule, Speaker_or_Performer)
CREATE TABLE Session_Speaker (
    Session_ID INT NOT NULL,
    Speaker_ID INT NOT NULL,
    PRIMARY KEY (Session_ID, Speaker_ID),
    FOREIGN KEY (Session_ID) REFERENCES Session_or_Schedule(Session_ID) ON DELETE CASCADE,
    FOREIGN KEY (Speaker_ID) REFERENCES Speaker_or_Performer(Speaker_ID) ON DELETE CASCADE,
    INDEX idx_speaker_id (Speaker_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Ticket Type Table (depends on Event)
CREATE TABLE Ticket_Type (
    Ticket_Type_ID INT PRIMARY KEY AUTO_INCREMENT,
    Event_ID INT NOT NULL,
    Name VARCHAR(50) NOT NULL,
    Price DECIMAL(10,2) NOT NULL,
    Total_Available INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    INDEX idx_event_id (Event_ID),
    UNIQUE KEY uk_event_ticket_type (Event_ID, Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Booking Table (depends on Attendee)
CREATE TABLE Booking (
    Booking_ID INT PRIMARY KEY AUTO_INCREMENT,
    Attendee_ID INT NOT NULL,
    Booking_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Total_Amount DECIMAL(10,2) NOT NULL,
    Payment_Status VARCHAR(20) DEFAULT 'Pending',
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Attendee_ID) REFERENCES Attendee(Attendee_ID) ON DELETE RESTRICT,
    INDEX idx_attendee_id (Attendee_ID),
    INDEX idx_booking_date (Booking_Date),
    INDEX idx_payment_status (Payment_Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Registration Table (depends on Booking, Event, Ticket_Type)
CREATE TABLE Registration (
    Registration_ID INT PRIMARY KEY AUTO_INCREMENT,
    Booking_ID INT NOT NULL,
    Event_ID INT NOT NULL,
    Ticket_Type_ID INT NOT NULL,
    Registration_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Status VARCHAR(20) DEFAULT 'Confirmed',
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Booking_ID) REFERENCES Booking(Booking_ID) ON DELETE CASCADE,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    FOREIGN KEY (Ticket_Type_ID) REFERENCES Ticket_Type(Ticket_Type_ID) ON DELETE RESTRICT,
    INDEX idx_booking_id (Booking_ID),
    INDEX idx_event_id (Event_ID),
    INDEX idx_ticket_type_id (Ticket_Type_ID),
    INDEX idx_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Payment Table (depends on Booking)
CREATE TABLE Payment (
    Payment_ID INT PRIMARY KEY AUTO_INCREMENT,
    Booking_ID INT NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    Payment_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Payment_Method VARCHAR(50) NOT NULL,
    Payment_Status VARCHAR(20) NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Booking_ID) REFERENCES Booking(Booking_ID) ON DELETE CASCADE,
    INDEX idx_booking_id (Booking_ID),
    INDEX idx_payment_date (Payment_Date),
    INDEX idx_payment_status (Payment_Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Event Sponsor Table (composite key, depends on Event, Sponsor)
CREATE TABLE Event_Sponsor (
    Event_ID INT NOT NULL,
    Sponsor_ID INT NOT NULL,
    Sponsorship_Tier VARCHAR(50),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Event_ID, Sponsor_ID),
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    FOREIGN KEY (Sponsor_ID) REFERENCES Sponsor(Sponsor_ID) ON DELETE CASCADE,
    INDEX idx_sponsor_id (Sponsor_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Feedback Table (depends on Event, Attendee)
CREATE TABLE Feedback (
    Feedback_ID INT PRIMARY KEY AUTO_INCREMENT,
    Event_ID INT NOT NULL,
    Attendee_ID INT NOT NULL,
    Rating INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
    Comments TEXT,
    Submission_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    FOREIGN KEY (Attendee_ID) REFERENCES Attendee(Attendee_ID) ON DELETE CASCADE,
    INDEX idx_event_id (Event_ID),
    INDEX idx_attendee_id (Attendee_ID),
    INDEX idx_rating (Rating),
    UNIQUE KEY uk_event_attendee_feedback (Event_ID, Attendee_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- CREATION VERIFICATION & INDEXES
-- =============================================================================

-- Set timezone for timestamp handling
SET SESSION time_zone='+00:00';

-- Enable foreign key constraints
SET FOREIGN_KEY_CHECKS=1;

-- Display completion message (for verification)
SELECT 'Database schema created successfully!' as Status;
SELECT GROUP_CONCAT(TABLE_NAME) as Tables FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'event_management';
