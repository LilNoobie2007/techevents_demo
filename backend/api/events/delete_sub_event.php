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

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$sub_event_id = $data['sub_event_id'] ?? '';

if (empty($sub_event_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Sub-event ID is required'
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT parent_event_id FROM sub_events WHERE id = ?");
    $stmt->execute([$sub_event_id]);
    $subEvent = $stmt->fetch(PDO::FETCH_ASSOC);
    $parent_event_id = $subEvent['parent_event_id'];

    $stmt = $pdo->prepare("DELETE FROM sub_events WHERE id = ?");
    $stmt->execute([$sub_event_id]);

    $stmt = $pdo->prepare("
        UPDATE events 
        SET sub_events_count = (
            SELECT COUNT(*) FROM sub_events WHERE parent_event_id = ?
        )
        WHERE id = ?
    ");
    $stmt->execute([$parent_event_id, $parent_event_id]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Sub-event deleted successfully'
    ]);

} catch (PDOException $e) {
    error_log("Delete Sub-Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to delete sub-event: ' . $e->getMessage()
    ]);
}
?>