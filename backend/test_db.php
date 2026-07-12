<?php
// backend/test_db.php - Test Database Connection

require_once 'config/db.php';

echo "✅ Connected to database: " . DB_NAME . "<br><br>";

// Check tables
$result = $conn->query("SHOW TABLES");
echo "📋 Tables in database:<br>";
while ($row = $result->fetch_array()) {
    echo "- " . $row[0] . "<br>";
}

$conn->close();
?>