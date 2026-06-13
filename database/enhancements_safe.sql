-- =============================================================================
-- Event Management System - Safe Enhancement Migration
-- Run after database/schema.sql. This file preserves existing project tables.
-- =============================================================================

USE event_management;

CREATE TABLE IF NOT EXISTS Users (
    User_ID INT PRIMARY KEY AUTO_INCREMENT,
    First_Name VARCHAR(50) NOT NULL,
    Last_Name VARCHAR(50),
    Email VARCHAR(100) UNIQUE NOT NULL,
    Password_Hash VARCHAR(255) NOT NULL,
    Phone VARCHAR(20),
    User_Type ENUM('Admin', 'Organizer', 'Attendee') DEFAULT 'Attendee',
    Profile_Image VARCHAR(255),
    Is_Active BOOLEAN DEFAULT TRUE,
    Email_Verified BOOLEAN DEFAULT FALSE,
    Reset_Token VARCHAR(255),
    Reset_Token_Expiry DATETIME,
    Last_Login DATETIME,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (Email),
    INDEX idx_user_type (User_Type),
    INDEX idx_is_active (Is_Active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Event_Images (
    Image_ID INT PRIMARY KEY AUTO_INCREMENT,
    Event_ID INT NOT NULL,
    Image_Path VARCHAR(255) NOT NULL,
    Image_Type ENUM('Featured', 'Gallery', 'Banner') DEFAULT 'Gallery',
    Display_Order INT DEFAULT 0,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    INDEX idx_event_id (Event_ID),
    INDEX idx_image_type (Image_Type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Contact_Messages (
    Message_ID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL,
    Phone VARCHAR(20),
    Subject VARCHAR(200) NOT NULL,
    Message TEXT NOT NULL,
    Status ENUM('New', 'Read', 'Replied', 'Archived') DEFAULT 'New',
    Reply TEXT,
    Replied_By INT,
    Replied_At DATETIME,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (Status),
    INDEX idx_created_at (Created_At)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Booking_Cancellations (
    Cancellation_ID INT PRIMARY KEY AUTO_INCREMENT,
    Booking_ID INT NOT NULL,
    Cancelled_By INT NOT NULL,
    Cancellation_Reason TEXT NOT NULL,
    Refund_Amount DECIMAL(10,2),
    Refund_Status ENUM('Pending', 'Processed', 'Rejected') DEFAULT 'Pending',
    Cancellation_Date DATETIME DEFAULT CURRENT_TIMESTAMP,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_booking_id (Booking_ID),
    INDEX idx_cancelled_by (Cancelled_By),
    INDEX idx_refund_status (Refund_Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Notifications (
    Notification_ID INT PRIMARY KEY AUTO_INCREMENT,
    User_ID INT NOT NULL,
    Type ENUM('Booking', 'Cancellation', 'Payment', 'Event_Update', 'System') NOT NULL,
    Title VARCHAR(200) NOT NULL,
    Message TEXT NOT NULL,
    Related_ID INT,
    Is_Read BOOLEAN DEFAULT FALSE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (User_ID),
    INDEX idx_is_read (Is_Read),
    INDEX idx_type (Type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Email_Logs (
    Log_ID INT PRIMARY KEY AUTO_INCREMENT,
    Recipient_Email VARCHAR(100) NOT NULL,
    Subject VARCHAR(200) NOT NULL,
    Email_Type ENUM('Booking_Confirmation', 'Cancellation', 'Password_Reset', 'Event_Update', 'Contact_Reply') NOT NULL,
    Status ENUM('Sent', 'Failed', 'Pending') DEFAULT 'Pending',
    Error_Message TEXT,
    Sent_At DATETIME,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_recipient (Recipient_Email),
    INDEX idx_status (Status),
    INDEX idx_email_type (Email_Type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS FAQ (
    FAQ_ID INT PRIMARY KEY AUTO_INCREMENT,
    Question TEXT NOT NULL,
    Answer TEXT NOT NULL,
    Category VARCHAR(50) DEFAULT 'General',
    Display_Order INT DEFAULT 0,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (Category),
    INDEX idx_is_active (Is_Active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Testimonials (
    Testimonial_ID INT PRIMARY KEY AUTO_INCREMENT,
    User_ID INT,
    Name VARCHAR(100) NOT NULL,
    Position VARCHAR(100),
    Company VARCHAR(100),
    Testimonial_Text TEXT NOT NULL,
    Rating INT,
    Image_Path VARCHAR(255),
    Is_Featured BOOLEAN DEFAULT FALSE,
    Is_Approved BOOLEAN DEFAULT FALSE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_is_featured (Is_Featured),
    INDEX idx_is_approved (Is_Approved)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER //
CREATE PROCEDURE add_column_if_missing(
    IN table_name_in VARCHAR(64),
    IN column_name_in VARCHAR(64),
    IN alter_sql_in TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = table_name_in
          AND COLUMN_NAME = column_name_in
    ) THEN
        SET @ddl = alter_sql_in;
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//
DELIMITER ;

CALL add_column_if_missing('Event', 'Image_Path', 'ALTER TABLE Event ADD COLUMN Image_Path VARCHAR(255) AFTER Description');
CALL add_column_if_missing('Event', 'Total_Seats', 'ALTER TABLE Event ADD COLUMN Total_Seats INT DEFAULT 0 AFTER Image_Path');
CALL add_column_if_missing('Event', 'Reserved_Seats', 'ALTER TABLE Event ADD COLUMN Reserved_Seats INT DEFAULT 0 AFTER Total_Seats');
CALL add_column_if_missing('Attendee', 'User_ID', 'ALTER TABLE Attendee ADD COLUMN User_ID INT AFTER Attendee_ID');
CALL add_column_if_missing('Attendee', 'Password_Hash', 'ALTER TABLE Attendee ADD COLUMN Password_Hash VARCHAR(255) AFTER Email');
CALL add_column_if_missing('Organizer', 'User_ID', 'ALTER TABLE Organizer ADD COLUMN User_ID INT AFTER Organizer_ID');

DROP PROCEDURE add_column_if_missing;

INSERT INTO Users (First_Name, Last_Name, Email, Password_Hash, User_Type, Is_Active, Email_Verified)
VALUES ('Admin', 'User', 'admin@eventmgmt.com', '$2a$10$NoSWSyXzMymmI8u42VDPY.63j1FXiAZAYK1MsmJXt1WFTFo0ga0zq', 'Admin', TRUE, TRUE)
ON DUPLICATE KEY UPDATE User_Type = 'Admin', Is_Active = TRUE, Email_Verified = TRUE;

INSERT INTO FAQ (Question, Answer, Category, Display_Order, Is_Active)
SELECT * FROM (
    SELECT 'How do I book tickets?', 'Browse events, select tickets, and complete checkout.', 'Booking', 1, TRUE UNION ALL
    SELECT 'Can I cancel my booking?', 'Yes. Open your dashboard, enter a reason, and submit cancellation.', 'Cancellation', 2, TRUE UNION ALL
    SELECT 'How do I receive tickets?', 'The system records the ticket and payment receipt after checkout.', 'Tickets', 3, TRUE UNION ALL
    SELECT 'Who can manage events?', 'Admins and organizers can create, update, and manage events.', 'Events', 4, TRUE
) seed
WHERE NOT EXISTS (SELECT 1 FROM FAQ LIMIT 1);

DROP VIEW IF EXISTS vw_dashboard_stats;
CREATE VIEW vw_dashboard_stats AS
SELECT 
    (SELECT COUNT(*) FROM Event) AS total_events,
    (SELECT COUNT(*) FROM Event WHERE Status = 'Upcoming') AS upcoming_events,
    (SELECT COUNT(*) FROM Users WHERE User_Type = 'Attendee') AS total_users,
    (SELECT COUNT(*) FROM Booking) AS total_bookings,
    (SELECT COALESCE(SUM(Total_Amount), 0) FROM Booking WHERE Payment_Status = 'Completed') AS total_revenue,
    (SELECT COUNT(*) FROM Booking WHERE DATE(Booking_Date) = CURDATE()) AS today_bookings;

DROP VIEW IF EXISTS vw_event_revenue;
CREATE VIEW vw_event_revenue AS
SELECT 
    e.Event_ID,
    e.Title,
    e.Start_Date,
    COUNT(DISTINCT b.Booking_ID) AS total_bookings,
    COUNT(r.Registration_ID) AS total_tickets_sold,
    COALESCE(SUM(b.Total_Amount), 0) AS total_revenue,
    e.Status
FROM Event e
LEFT JOIN Registration r ON e.Event_ID = r.Event_ID
LEFT JOIN Booking b ON r.Booking_ID = b.Booking_ID
GROUP BY e.Event_ID, e.Title, e.Start_Date, e.Status;

DROP VIEW IF EXISTS vw_user_booking_history;
CREATE VIEW vw_user_booking_history AS
SELECT 
    u.User_ID,
    u.First_Name,
    u.Last_Name,
    u.Email,
    b.Booking_ID,
    b.Booking_Date,
    b.Total_Amount,
    b.Payment_Status,
    e.Event_ID,
    e.Title AS Event_Title,
    e.Start_Date AS Event_Date,
    COUNT(r.Registration_ID) AS Tickets_Count
FROM Users u
LEFT JOIN Attendee a ON u.User_ID = a.User_ID
LEFT JOIN Booking b ON a.Attendee_ID = b.Attendee_ID
LEFT JOIN Registration r ON b.Booking_ID = r.Booking_ID
LEFT JOIN Event e ON r.Event_ID = e.Event_ID
GROUP BY u.User_ID, u.First_Name, u.Last_Name, u.Email, b.Booking_ID, b.Booking_Date,
         b.Total_Amount, b.Payment_Status, e.Event_ID, e.Title, e.Start_Date;

SELECT 'Safe enhancement migration completed.' AS Status;
