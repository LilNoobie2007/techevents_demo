<?php
// ============================================
// TEST DATABASE CONNECTION
// ============================================

// Include database connection
require_once 'config/db.php';

// Set display for browser
echo "<!DOCTYPE html>";
echo "<html>";
echo "<head>";
echo "<title>Database Connection Test</title>";
echo "<style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #2c3e50; }
    .success { color: #27ae60; font-weight: bold; }
    .info { background: #ecf0f1; padding: 15px; border-radius: 5px; margin: 10px 0; }
    .table-list { margin: 20px 0; }
    .table-item { background: #f8f9fa; padding: 10px; margin: 5px 0; border-radius: 3px; border-left: 4px solid #3498db; }
    hr { border: 1px solid #ecf0f1; margin: 20px 0; }
    .stats { background: #2ecc71; color: white; padding: 15px; border-radius: 5px; }
</style>";
echo "</head>";
echo "<body>";
echo "<div class='container'>";

echo "<h1>🔌 Database Connection Test</h1>";
echo "<hr>";

// Check if connection exists
if (isset($conn) && $conn->ping()) {
    echo "<div class='stats'>✅ Database connected successfully!</div>";
    
    echo "<div class='info'>";
    echo "<strong>Connection Info:</strong><br>";
    echo "Host: " . $conn->host_info . "<br>";
    echo "Database: " . $conn->dbname . "<br>";  // Fixed: dbname not Sdbname
    echo "Character Set: " . $conn->character_set_name() . "<br>";
    echo "Server Version: " . $conn->server_info . "<br>";
    echo "</div>";
    
    // Get all tables with row counts
    echo "<h3>📊 Tables in Database:</h3>";
    echo "<div class='table-list'>";
    
    $result = $conn->query("SHOW TABLES");
    if ($result && $result->num_rows > 0) {
        $totalRows = 0;
        while ($row = $result->fetch_row()) {
            $tableName = $row[0];
            $countResult = $conn->query("SELECT COUNT(*) as total FROM `$tableName`");
            $rowCount = $countResult ? $countResult->fetch_assoc()['total'] : 0;
            $totalRows += $rowCount;
            echo "<div class='table-item'>📄 <strong>$tableName</strong> - $rowCount rows</div>";
        }
        echo "<p>Total: <strong>" . $result->num_rows . "</strong> tables | <strong>$totalRows</strong> total rows</p>";
    } else {
        echo "<p>No tables found in database.</p>";
    }
    echo "</div>";
    
    // Sample data from users
    echo "<hr>";
    echo "<h3>👤 Sample Users:</h3>";
    
    $result = $conn->query("SELECT id, name, email, role, created_at FROM users LIMIT 5");
    if ($result && $result->num_rows > 0) {
        echo "<table border='1' cellpadding='8' style='border-collapse: collapse; width: 100%;'>";
        echo "<tr style='background: #3498db; color: white;'>";
        echo "<th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Created</th>";
        echo "</tr>";
        while ($row = $result->fetch_assoc()) {
            echo "<tr>";
            echo "<td>" . $row['id'] . "</td>";
            echo "<td>" . htmlspecialchars($row['name']) . "</td>";
            echo "<td>" . htmlspecialchars($row['email']) . "</td>";
            echo "<td>" . $row['role'] . "</td>";
            echo "<td>" . $row['created_at'] . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "<p>No users found. Add a user to test.</p>";
    }
    
    // Sample events
    echo "<hr>";
    echo "<h3>📅 Sample Events:</h3>";
    
    $result = $conn->query("SELECT id, title, date, venue, category, price FROM events LIMIT 5");
    if ($result && $result->num_rows > 0) {
        echo "<table border='1' cellpadding='8' style='border-collapse: collapse; width: 100%;'>";
        echo "<tr style='background: #e67e22; color: white;'>";
        echo "<th>ID</th><th>Title</th><th>Date</th><th>Venue</th><th>Category</th><th>Price</th>";
        echo "</tr>";
        while ($row = $result->fetch_assoc()) {
            echo "<tr>";
            echo "<td>" . $row['id'] . "</td>";
            echo "<td>" . htmlspecialchars($row['title']) . "</td>";
            echo "<td>" . $row['date'] . "</td>";
            echo "<td>" . htmlspecialchars($row['venue']) . "</td>";
            echo "<td>" . $row['category'] . "</td>";
            echo "<td>₹" . $row['price'] . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "<p>No events found. Add an event to test.</p>";
    }
    
} else {
    echo "<div class='error'>❌ Database connection failed!</div>";
    echo "<div class='info'>";
    echo "Please check:<br>";
    echo "1. MySQL is running in XAMPP (green indicator)<br>";
    echo "2. Database 'campus_vibe' exists in phpMyAdmin<br>";
    echo "3. Database credentials in config/db.php are correct";
    echo "</div>";
}

echo "<hr>";
echo "<p><small>Test completed at: " . date('Y-m-d H:i:s') . "</small></p>";
echo "</div>";
echo "</body>";
echo "</html>";

// Close connection
if (isset($conn)) {
    $conn->close();
}
?>