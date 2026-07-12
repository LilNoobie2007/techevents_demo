<?php
// backend/api/events/get_sub_events.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization');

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

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$parent_event_id = isset($data['parent_event_id']) ? $data['parent_event_id'] : '';

if (empty($parent_event_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Parent event ID is required'
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT s.*, 
               (SELECT COUNT(*) FROM sub_event_registrations WHERE sub_event_id = s.id) as registered_count
        FROM sub_events s
        WHERE s.parent_event_id = ?
        ORDER BY s.id ASC
    ");
    $stmt->execute([$parent_event_id]);
    $subEvents = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'sub_events' => $subEvents,
        'count' => count($subEvents)
    ]);

} catch (PDOException $e) {
    error_log("Get Sub-Events Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>