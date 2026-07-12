<?php
// Test script to create an event
require_once 'config/db.php';

$title = 'Test Event';
$description = 'This is a test event';
$eventDate = date('Y-m-d');
$eventTime = date('H:i:s');
$userId = 1; // Change to a valid user ID from your database

$stmt = $conn->prepare("
    INSERT INTO events (title, description, event_date, event_time, created_by, created_by_type) 
    VALUES (?, ?, ?, ?, ?, 'management')
");
$stmt->bind_param("ssssi", $title, $description, $eventDate, $eventTime, $userId);

if ($stmt->execute()) {
    echo "✅ Event created successfully! ID: " . $conn->insert_id;
} else {
    echo "❌ Error: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>