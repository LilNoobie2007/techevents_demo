<?php
// backend/api/tickets/verify.php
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

$ticket_code = isset($data['ticket_code']) ? trim($data['ticket_code']) : '';
$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;

if (empty($ticket_code) || !$event_id) {
    echo json_encode(['status' => 'error', 'message' => 'Ticket code and Event ID are required']);
    exit;
}

try {
    // Get ticket details
    $stmt = $pdo->prepare("
        SELECT 
            t.*,
            e.title as event_title,
            tt.name as ticket_type_name
        FROM tickets t
        LEFT JOIN events e ON t.event_id = e.id
        LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
        WHERE t.ticket_code = ? AND t.event_id = ?
    ");
    $stmt->execute([$ticket_code, $event_id]);
    $ticket = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$ticket) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid ticket code'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Ticket is valid',
        'ticket' => $ticket
    ]);

} catch (PDOException $e) {
    error_log("Verify Ticket Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>