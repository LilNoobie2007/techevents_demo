<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 0);

$host = 'localhost';
$dbname = 'campus_vibe';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES 'utf8mb4'");
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

try {
    $today = date('Y-m-d');
    
    // ✅ Since sub_events are in separate table, events table only has main events
    $stmt = $pdo->prepare("
        SELECT e.*, 
               e.sub_events_count as sub_events_count,
               e.sub_events_count > 0 as has_sub_events
        FROM events e
        WHERE e.status IN ('published', 'ongoing')
        AND e.event_date >= ?
        ORDER BY e.event_date ASC, e.created_at DESC
    ");
    $stmt->execute([$today]);
    $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'events' => $events,
        'count' => count($events)
    ]);

} catch (PDOException $e) {
    error_log("Get All Events Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>