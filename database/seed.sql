-- ==========================================================
-- Cloud-Based Smart Waste Collection Monitoring System
-- Database Seed Data: Realistic Demonstration Records
-- ==========================================================

USE smart_waste_management;

-- Disable foreign key checks during seed
SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE activity_logs;
TRUNCATE TABLE collection_history;
TRUNCATE TABLE notifications;
TRUNCATE TABLE complaints;
TRUNCATE TABLE collection_tasks;
TRUNCATE TABLE sensor_readings;
TRUNCATE TABLE waste_bins;
TRUNCATE TABLE vehicles;
TRUNCATE TABLE drivers;
TRUNCATE TABLE users;

-- ----------------------------------------------------------
-- 1. Insert Demo Users
-- Passwords:
-- Admin:   Admin@123 -> $2a$10$iMcVDTfaYEnztveFL5pl8e9rIkxPBr5BiIepyL5I.F8bhMJOYR6G.
-- Drivers: Driver@123 -> $2a$10$5leRisshLRh9UV0.cnC6sOhz1RCIB8O024.u60EjnqsihVPyJ0zHW
-- Public:  User@123   -> $2a$10$IF2mR5uGVkBhgOVCFsCwsub2HKXtz5FDGrh3YOV8x4ftyELRWqrpq
-- ----------------------------------------------------------
INSERT INTO users (id, full_name, email, password_hash, role, phone, address) VALUES
(1, 'Municipal Operations Admin', 'admin@smartwaste.com', '$2a$10$iMcVDTfaYEnztveFL5pl8e9rIkxPBr5BiIepyL5I.F8bhMJOYR6G.', 'admin', '+91 98765 43210', 'City Municipal Corporation Headquarters, Central Zone'),
(2, 'Rajesh Kumar (Driver)', 'driver@smartwaste.com', '$2a$10$5leRisshLRh9UV0.cnC6sOhz1RCIB8O024.u60EjnqsihVPyJ0zHW', 'driver', '+91 98123 45678', 'Staff Quarters Block C, Waste Depot 1'),
(3, 'Amit Sharma (Driver)', 'driver2@smartwaste.com', '$2a$10$5leRisshLRh9UV0.cnC6sOhz1RCIB8O024.u60EjnqsihVPyJ0zHW', 'driver', '+91 98234 56789', 'Staff Quarters Block D, Waste Depot 2'),
(4, 'Priya Patel (Citizen)', 'citizen@smartwaste.com', '$2a$10$IF2mR5uGVkBhgOVCFsCwsub2HKXtz5FDGrh3YOV8x4ftyELRWqrpq', 'user', '+91 98345 67890', 'Apartment 402, Green Meadows, Tech Park Area'),
(5, 'Sunil Verma (Citizen)', 'citizen2@smartwaste.com', '$2a$10$IF2mR5uGVkBhgOVCFsCwsub2HKXtz5FDGrh3YOV8x4ftyELRWqrpq', 'user', '+91 98456 78901', 'House 12, Rosewood Lane, Sector 4');

-- ----------------------------------------------------------
-- 2. Insert Vehicles (assigned_driver_id set to NULL initially)
-- ----------------------------------------------------------
INSERT INTO vehicles (id, registration_number, vehicle_type, capacity_kg, current_status, assigned_driver_id, current_latitude, current_longitude, last_location_update) VALUES
(1, 'KA-01-WM-1001', 'Compactor Truck', 8000.00, 'active', NULL, 12.972442, 77.580643, NOW()),
(2, 'KA-01-WM-1002', 'Tipper Truck', 6000.00, 'on_route', NULL, 12.985600, 77.605000, NOW()),
(3, 'KA-01-WM-1003', 'Electric Waste Van', 3000.00, 'active', NULL, 12.961000, 77.638000, NOW()),
(4, 'KA-01-WM-1004', 'Heavy Compactor', 10000.00, 'maintenance', NULL, 12.955000, 77.568000, NOW());

-- ----------------------------------------------------------
-- 3. Insert Drivers
-- ----------------------------------------------------------
INSERT INTO drivers (id, user_id, name, phone, email, license_number, availability_status, assigned_vehicle_id) VALUES
(1, 2, 'Rajesh Kumar', '+91 98123 45678', 'driver@smartwaste.com', 'DL-KA01-2015-004321', 'available', 1),
(2, 3, 'Amit Sharma', '+91 98234 56789', 'driver2@smartwaste.com', 'DL-KA01-2018-009876', 'on_duty', 2);

-- Update assigned drivers for vehicles
UPDATE vehicles SET assigned_driver_id = 1 WHERE id = 1;
UPDATE vehicles SET assigned_driver_id = 2 WHERE id = 2;

-- ----------------------------------------------------------
-- 4. Insert Waste Bins
-- Status rules:
-- 0-59%: Normal
-- 60-79%: Nearly Full
-- 80-99%: Collection Required
-- 100%: Overflowing
-- ----------------------------------------------------------
INSERT INTO waste_bins (id, bin_code, bin_name, bin_type, capacity_liters, current_fill_level, latitude, longitude, area_address, installation_date, last_sensor_update, operational_status, collection_schedule, status_category) VALUES
(1, 'BIN-BLR-001', 'Commercial St. North Hub', 'General Waste', 1200, 88, 12.982200, 77.608300, 'Commercial Street, Tasker Town, Central Bangalore', '2024-01-15', NOW(), 'active', 'Daily', 'Collection Required'),
(2, 'BIN-BLR-002', 'Tech Park Zone A', 'Recyclable', 1000, 100, 12.935200, 77.694600, 'Outer Ring Road, Bellandur Eco-Space Gate 1', '2024-02-10', NOW(), 'active', 'Daily', 'Overflowing'),
(3, 'BIN-BLR-003', 'Green Park Gardens', 'Organic', 800, 42, 12.971600, 77.594600, 'Cubbon Park Entrance, Kasturba Road', '2024-03-01', NOW(), 'active', 'Twice a Week', 'Normal'),
(4, 'BIN-BLR-004', 'Central Metro Station Exit 2', 'General Waste', 1500, 95, 12.975700, 77.572800, 'Majestic Interchange Metro Concourse', '2024-01-20', NOW(), 'active', 'Daily', 'Collection Required'),
(5, 'BIN-BLR-005', 'Civic Hospital West Wing', 'Hazardous', 500, 25, 12.959200, 77.573900, 'Victoria Hospital Complex, Fort Area', '2024-02-18', NOW(), 'active', 'On Demand', 'Normal'),
(6, 'BIN-BLR-006', 'Market Yard East Gate', 'Organic', 2000, 74, 12.963400, 77.577800, 'KR Market Vegetable Terminal', '2024-01-05', NOW(), 'active', 'Daily', 'Nearly Full'),
(7, 'BIN-BLR-007', 'University Campus Library', 'Recyclable', 1000, 35, 12.979800, 77.590700, 'Central College Campus, Ambedkar Veedhi', '2024-03-12', NOW(), 'active', 'Weekly', 'Normal'),
(8, 'BIN-BLR-008', 'Residential Colony Sector 4', 'General Waste', 1000, 100, 12.927900, 77.627100, 'Koramangala 4th Block, 80 Feet Road', '2024-02-01', NOW(), 'active', 'Daily', 'Overflowing'),
(9, 'BIN-BLR-009', 'Industrial Estate Lane 3', 'Electronic', 800, 68, 12.991500, 77.552400, 'Rajajinagar Industrial Area Phase 1', '2024-01-28', NOW(), 'active', 'Weekly', 'Nearly Full'),
(10, 'BIN-BLR-010', 'Waterfront Promenade', 'General Waste', 1200, 18, 12.986000, 77.620000, 'Ulsoor Lake South Promenade Walkway', '2024-03-20', NOW(), 'active', 'Twice a Week', 'Normal');

-- ----------------------------------------------------------
-- 5. Insert Sensor Readings History (Simulated telemetry)
-- ----------------------------------------------------------
INSERT INTO sensor_readings (bin_id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json) VALUES
-- Bin 1 progression
(1, 45, 98, 90, DATE_SUB(NOW(), INTERVAL 18 HOUR), TRUE, '{"ultrasonic_cm": 66, "temperature_c": 26.5}'),
(1, 65, 97, 88, DATE_SUB(NOW(), INTERVAL 12 HOUR), TRUE, '{"ultrasonic_cm": 42, "temperature_c": 28.1}'),
(1, 78, 96, 85, DATE_SUB(NOW(), INTERVAL 6 HOUR), TRUE, '{"ultrasonic_cm": 26, "temperature_c": 29.4}'),
(1, 88, 95, 87, NOW(), TRUE, '{"ultrasonic_cm": 14, "temperature_c": 27.2}'),
-- Bin 2 progression (Overflowing)
(2, 60, 92, 85, DATE_SUB(NOW(), INTERVAL 24 HOUR), TRUE, '{"ultrasonic_cm": 40, "temperature_c": 25.0}'),
(2, 82, 91, 84, DATE_SUB(NOW(), INTERVAL 12 HOUR), TRUE, '{"ultrasonic_cm": 18, "temperature_c": 27.8}'),
(2, 94, 90, 83, DATE_SUB(NOW(), INTERVAL 4 HOUR), TRUE, '{"ultrasonic_cm": 6, "temperature_c": 29.0}'),
(2, 100, 89, 82, NOW(), TRUE, '{"ultrasonic_cm": 0, "temperature_c": 30.1}'),
-- Bin 4 progression
(4, 50, 96, 92, DATE_SUB(NOW(), INTERVAL 16 HOUR), TRUE, '{"ultrasonic_cm": 75, "temperature_c": 26.0}'),
(4, 75, 95, 91, DATE_SUB(NOW(), INTERVAL 8 HOUR), TRUE, '{"ultrasonic_cm": 38, "temperature_c": 28.5}'),
(4, 95, 94, 90, NOW(), TRUE, '{"ultrasonic_cm": 8, "temperature_c": 28.8}'),
-- Bin 8 progression (Overflowing)
(8, 70, 93, 89, DATE_SUB(NOW(), INTERVAL 14 HOUR), TRUE, '{"ultrasonic_cm": 30, "temperature_c": 26.3}'),
(8, 89, 92, 87, DATE_SUB(NOW(), INTERVAL 6 HOUR), TRUE, '{"ultrasonic_cm": 11, "temperature_c": 27.9}'),
(8, 100, 91, 86, NOW(), TRUE, '{"ultrasonic_cm": 0, "temperature_c": 29.2}');

-- ----------------------------------------------------------
-- 6. Insert Collection Tasks
-- ----------------------------------------------------------
INSERT INTO collection_tasks (id, task_code, bin_id, assigned_driver_id, assigned_vehicle_id, scheduled_date, priority, status, start_time, completion_time, notes, created_by) VALUES
(1, 'TASK-2026-001', 2, 2, 2, NOW(), 'Urgent', 'In Progress', DATE_SUB(NOW(), INTERVAL 30 MINUTE), NULL, 'Clear overflowing bin at Tech Park Zone A gate', 1),
(2, 'TASK-2026-002', 1, 1, 1, NOW(), 'High', 'Pending', NULL, NULL, 'Commercial Street North bin has exceeded 85% capacity', 1),
(3, 'TASK-2026-003', 4, 1, 1, DATE_ADD(NOW(), INTERVAL 2 HOUR), 'High', 'Pending', NULL, NULL, 'Central Metro Station collection scheduled for afternoon', 1),
(4, 'TASK-2026-004', 8, 2, 2, NOW(), 'Urgent', 'Pending', NULL, NULL, 'Koramangala 4th Block bin overflow reported by residents', 1),
(5, 'TASK-2026-005', 3, 1, 1, DATE_SUB(NOW(), INTERVAL 1 DAY), 'Medium', 'Completed', DATE_SUB(NOW(), INTERVAL 26 HOUR), DATE_SUB(NOW(), INTERVAL 25 HOUR), 'Routine organic waste clearance completed successfully', 1),
(6, 'TASK-2026-006', 7, 2, 2, DATE_SUB(NOW(), INTERVAL 2 DAY), 'Low', 'Missed', NULL, NULL, 'Vehicle breakdown delayed campus pickup', 1);

-- ----------------------------------------------------------
-- 7. Insert Complaints
-- ----------------------------------------------------------
INSERT INTO complaints (id, complaint_code, submitted_by, category, description, location, bin_id, photo_url, priority, status, resolution_notes, resolved_at) VALUES
(1, 'CMP-2026-101', 4, 'Overflowing Bins', 'Waste is spilling onto the pedestrian sidewalk near Tech Park Gate 1. Dogs are scattering food containers.', 'Outer Ring Road, Bellandur Eco-Space Gate 1', 2, NULL, 'High', 'Assigned', 'Task TASK-2026-001 created and assigned to Driver Amit Sharma.', NULL),
(2, 'CMP-2026-102', 5, 'Overflowing Bins', 'Bin completely filled since morning and emitting foul odor near Rosewood Lane.', 'Koramangala 4th Block, 80 Feet Road', 8, NULL, 'High', 'Under Review', 'Inspection team verified level is 100%. Scheduling dispatch.', NULL),
(3, 'CMP-2026-103', 4, 'Damaged Bins', 'Lid hinge of the recyclable bin is broken and loose, causing rain water to enter.', 'Commercial Street, Tasker Town', 1, NULL, 'Medium', 'Submitted', NULL, NULL),
(4, 'CMP-2026-104', 5, 'Missed Waste Collection', 'Scheduled Tuesday morning residential collection was not executed.', 'Rosewood Lane Sector 4', NULL, NULL, 'Medium', 'Resolved', 'Special cleanup truck dispatched on Wednesday morning at 10 AM.', DATE_SUB(NOW(), INTERVAL 1 DAY));

-- ----------------------------------------------------------
-- 8. Insert In-App Notifications
-- ----------------------------------------------------------
INSERT INTO notifications (id, user_id, title, message, type, related_entity_type, related_entity_id, is_read, created_at) VALUES
(1, 1, 'CRITICAL: Bin Overflow Alert', 'Bin BIN-BLR-002 (Tech Park Zone A) has reached 100% capacity!', 'overflow_alert', 'bin', 2, FALSE, DATE_SUB(NOW(), INTERVAL 35 MINUTE)),
(2, 1, 'CRITICAL: Bin Overflow Alert', 'Bin BIN-BLR-008 (Residential Colony Sector 4) has reached 100% capacity!', 'overflow_alert', 'bin', 8, FALSE, DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
(3, 1, 'HIGH: Collection Threshold Reached', 'Bin BIN-BLR-004 (Central Metro Station) is at 95% fill level.', 'fill_alert', 'bin', 4, FALSE, DATE_SUB(NOW(), INTERVAL 45 MINUTE)),
(4, 1, 'New Citizen Complaint', 'Priya Patel submitted complaint CMP-2026-101 regarding overflowing bin.', 'complaint', 'complaint', 1, TRUE, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(5, 2, 'New Collection Task Assigned', 'Task TASK-2026-002 (Commercial St. North Hub) assigned to you.', 'schedule', 'task', 2, FALSE, DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(6, 3, 'Urgent Collection Dispatched', 'Task TASK-2026-001 (Tech Park Zone A) marked In Progress.', 'schedule', 'task', 1, TRUE, DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(7, 4, 'Complaint Status Updated', 'Your complaint CMP-2026-101 status changed to Assigned. Collection vehicle en route.', 'complaint', 'complaint', 1, FALSE, DATE_SUB(NOW(), INTERVAL 25 MINUTE)),
(8, 5, 'Complaint Resolved', 'Your complaint CMP-2026-104 has been resolved with field verification.', 'complaint', 'complaint', 4, TRUE, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- ----------------------------------------------------------
-- 9. Insert Collection History
-- ----------------------------------------------------------
INSERT INTO collection_history (id, task_id, bin_id, driver_id, vehicle_id, collected_at, fill_level_before, waste_volume_liters, duration_minutes, notes) VALUES
(1, 5, 3, 1, 1, DATE_SUB(NOW(), INTERVAL 25 HOUR), 85, 680, 20, 'Normal organic waste collected and delivered to composting plant'),
(2, NULL, 6, 2, 2, DATE_SUB(NOW(), INTERVAL 30 HOUR), 92, 1840, 25, 'Market yard morning clear-out completed smoothly'),
(3, NULL, 10, 1, 1, DATE_SUB(NOW(), INTERVAL 48 HOUR), 78, 936, 15, 'Ulsoor lake promenade bin cleared and sanitized'),
(4, NULL, 1, 2, 2, DATE_SUB(NOW(), INTERVAL 52 HOUR), 90, 1080, 22, 'Commercial street midnight sweep completed');

-- ----------------------------------------------------------
-- 10. Insert Activity Logs
-- ----------------------------------------------------------
INSERT INTO activity_logs (id, user_id, user_name, action, details, ip_address, created_at) VALUES
(1, 1, 'Municipal Operations Admin', 'SYSTEM_INITIALIZATION', 'Smart Waste Management platform database initialized with baseline zones and bins', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, 1, 'Municipal Operations Admin', 'TASK_ASSIGNED', 'Assigned Task TASK-2026-001 to Driver Amit Sharma for Bin BIN-BLR-002', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 30 MINUTE)),
(3, 4, 'Priya Patel', 'COMPLAINT_FILED', 'Submitted complaint CMP-2026-101 for Outer Ring Road Tech Park bin overflow', '192.168.1.45', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(4, 3, 'Amit Sharma', 'TASK_STATUS_UPDATED', 'Updated Task TASK-2026-001 status to In Progress', '192.168.1.102', DATE_SUB(NOW(), INTERVAL 28 MINUTE)),
(5, 1, 'Municipal Operations Admin', 'SENSOR_SIMULATION', 'Triggered automated ultrasonic sensor telemetry batch update', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 10 MINUTE));

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
