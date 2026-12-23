-- ==========================================================
-- Cloud-Based Smart Waste Collection Monitoring System
-- Database Schema: smart_waste_management
-- Compatible with MySQL 8.0+ and MySQL Workbench
-- ==========================================================

DROP DATABASE IF EXISTS smart_waste_management;
CREATE DATABASE smart_waste_management
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE smart_waste_management;

-- ----------------------------------------------------------
-- 1. Users Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'driver', 'user') NOT NULL DEFAULT 'user',
    phone VARCHAR(20) NULL,
    address VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_role (role),
    INDEX idx_user_email (email)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 2. Vehicles Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    registration_number VARCHAR(50) NOT NULL UNIQUE,
    vehicle_type VARCHAR(50) NOT NULL DEFAULT 'Compactor Truck',
    capacity_kg DECIMAL(10, 2) NOT NULL DEFAULT 5000.00,
    current_status ENUM('active', 'maintenance', 'inactive', 'on_route') NOT NULL DEFAULT 'active',
    assigned_driver_id INT NULL,
    current_latitude DECIMAL(10, 8) NULL,
    current_longitude DECIMAL(11, 8) NULL,
    last_location_update TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vehicle_status (current_status)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 3. Drivers Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS drivers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    availability_status ENUM('available', 'on_duty', 'off_duty') NOT NULL DEFAULT 'available',
    assigned_vehicle_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_driver_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_driver_vehicle FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    INDEX idx_driver_status (availability_status)
) ENGINE=InnoDB;

-- Add reverse foreign key for vehicle driver assignment
ALTER TABLE vehicles 
ADD CONSTRAINT fk_vehicle_driver FOREIGN KEY (assigned_driver_id) REFERENCES drivers(id) ON DELETE SET NULL;

-- ----------------------------------------------------------
-- 4. Waste Bins Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS waste_bins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bin_code VARCHAR(50) NOT NULL UNIQUE,
    bin_name VARCHAR(100) NOT NULL,
    bin_type ENUM('General Waste', 'Recyclable', 'Organic', 'Hazardous', 'Electronic') NOT NULL DEFAULT 'General Waste',
    capacity_liters INT NOT NULL DEFAULT 1000,
    current_fill_level INT NOT NULL DEFAULT 0, -- 0 to 100 percentage
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    area_address VARCHAR(255) NOT NULL,
    installation_date DATE NOT NULL,
    last_sensor_update TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    operational_status ENUM('active', 'maintenance', 'damaged', 'decommissioned') NOT NULL DEFAULT 'active',
    collection_schedule VARCHAR(50) NOT NULL DEFAULT 'Daily',
    status_category ENUM('Normal', 'Nearly Full', 'Collection Required', 'Overflowing') NOT NULL DEFAULT 'Normal',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bin_status (status_category),
    INDEX idx_bin_operational (operational_status),
    INDEX idx_bin_type (bin_type),
    INDEX idx_bin_coordinates (latitude, longitude)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 5. Sensor Readings Table (Historical tracking)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS sensor_readings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bin_id INT NOT NULL,
    fill_level INT NOT NULL,
    battery_level INT DEFAULT 95,
    signal_strength INT DEFAULT 85,
    reading_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_simulated BOOLEAN DEFAULT TRUE,
    raw_data_json JSON NULL,
    CONSTRAINT fk_reading_bin FOREIGN KEY (bin_id) REFERENCES waste_bins(id) ON DELETE CASCADE,
    INDEX idx_reading_timestamp (reading_timestamp),
    INDEX idx_reading_bin_time (bin_id, reading_timestamp)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 6. Collection Tasks Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS collection_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_code VARCHAR(50) NOT NULL UNIQUE,
    bin_id INT NOT NULL,
    assigned_driver_id INT NULL,
    assigned_vehicle_id INT NULL,
    scheduled_date DATETIME NOT NULL,
    priority ENUM('Low', 'Medium', 'High', 'Urgent') NOT NULL DEFAULT 'Medium',
    status ENUM('Pending', 'In Progress', 'Completed', 'Missed') NOT NULL DEFAULT 'Pending',
    start_time TIMESTAMP NULL,
    completion_time TIMESTAMP NULL,
    notes TEXT NULL,
    created_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_task_bin FOREIGN KEY (bin_id) REFERENCES waste_bins(id) ON DELETE CASCADE,
    CONSTRAINT fk_task_driver FOREIGN KEY (assigned_driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
    CONSTRAINT fk_task_vehicle FOREIGN KEY (assigned_vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    CONSTRAINT fk_task_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_task_status (status),
    INDEX idx_task_priority (priority),
    INDEX idx_task_driver (assigned_driver_id),
    INDEX idx_task_date (scheduled_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 7. Complaints Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    complaint_code VARCHAR(50) NOT NULL UNIQUE,
    submitted_by INT NOT NULL,
    category ENUM('Overflowing Bins', 'Missed Waste Collection', 'Damaged Bins', 'Uncollected Waste', 'Illegal Dumping', 'Other') NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(255) NOT NULL,
    bin_id INT NULL,
    photo_url VARCHAR(255) NULL,
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    status ENUM('Submitted', 'Under Review', 'Assigned', 'Resolved', 'Rejected') NOT NULL DEFAULT 'Submitted',
    resolution_notes TEXT NULL,
    resolved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaint_user FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_complaint_bin FOREIGN KEY (bin_id) REFERENCES waste_bins(id) ON DELETE SET NULL,
    INDEX idx_complaint_status (status),
    INDEX idx_complaint_user (submitted_by),
    INDEX idx_complaint_category (category)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 8. Notifications Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL, -- NULL denotes broad admin/system notification
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('fill_alert', 'overflow_alert', 'schedule', 'missed_task', 'complaint', 'task_complete', 'system') NOT NULL,
    related_entity_type VARCHAR(50) NULL, -- 'bin', 'task', 'complaint'
    related_entity_id INT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notification_user_read (user_id, is_read),
    INDEX idx_notification_created (created_at)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 9. Collection History Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS collection_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NULL,
    bin_id INT NOT NULL,
    driver_id INT NULL,
    vehicle_id INT NULL,
    collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fill_level_before INT NOT NULL,
    waste_volume_liters INT NOT NULL,
    duration_minutes INT DEFAULT 15,
    notes VARCHAR(255) NULL,
    CONSTRAINT fk_history_task FOREIGN KEY (task_id) REFERENCES collection_tasks(id) ON DELETE SET NULL,
    CONSTRAINT fk_history_bin FOREIGN KEY (bin_id) REFERENCES waste_bins(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_driver FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
    CONSTRAINT fk_history_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
    INDEX idx_history_collected_at (collected_at),
    INDEX idx_history_bin (bin_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- 10. Activity Logs Table
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    user_name VARCHAR(100) NULL,
    action VARCHAR(100) NOT NULL,
    details TEXT NULL,
    ip_address VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_activity_created (created_at)
) ENGINE=InnoDB;
