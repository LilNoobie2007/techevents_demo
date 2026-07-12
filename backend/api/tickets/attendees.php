<?php
// backend/api/tickets/attendees.php - Get Event Attendees
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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

$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;
$event_id = isset($_GET['event_id']) ? intval($_GET['event_id']) : $event_id;

if (!$event_id) {
    echo json_encode(['status' => 'error', 'message' => 'Event ID is required']);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT 
            u.id as user_id,
            u.name as user_name,
            u.email as user_email,
            t.ticket_number,
            t.price,
            t.purchase_date,
            t.used,
            t.used_at,
            tt.name as ticket_type
        FROM tickets t
        JOIN users u ON t.user_id = u.id
        LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
        WHERE t.event_id = ?
        ORDER BY t.purchase_date DESC
    ");
    $stmt->execute([$event_id]);
    $attendees = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'attendees' => $attendees,
        'count' => count($attendees)
    ]);

} catch (PDOException $e) {
    error_log("Get Attendees Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>