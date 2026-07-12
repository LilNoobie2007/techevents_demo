<?php
// backend/api/tickets/scan_sub_event.php - Scan Sub-Event Ticket
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 1);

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

$sub_event_id = isset($data['sub_event_id']) ? intval($data['sub_event_id']) : 0;
$user_id = isset($data['user_id']) ? intval($data['user_id']) : 0;

if (!$sub_event_id || !$user_id) {
    echo json_encode(['status' => 'error', 'message' => 'Sub-event ID and User ID are required']);
    exit;
}

try {
    // Check if registered
    $stmt = $pdo->prepare("
        SELECT * FROM sub_event_registrations 
        WHERE sub_event_id = ? AND user_id = ? AND status = 'approved'
    ");
    $stmt->execute([$sub_event_id, $user_id]);
    $registration = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$registration) {
        echo json_encode([
            'status' => 'error',
            'message' => 'User not registered for this sub-event'
        ]);
        exit;
    }

    // Update registration status (mark as scanned/used)
    $stmt = $pdo->prepare("
        UPDATE sub_event_registrations 
        SET status = 'scanned', updated_at = NOW() 
        WHERE id = ?
    ");
    $stmt->execute([$registration['id']]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Sub-event ticket scanned successfully',
        'registration' => $registration
    ]);

} catch (PDOException $e) {
    error_log("Scan Sub-Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>