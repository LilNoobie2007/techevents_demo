<?php
// backend/api/tickets/get_ticket_with_sub_events.php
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

$ticket_id = isset($data['ticket_id']) ? intval($data['ticket_id']) : 0;

if (!$ticket_id) {
    echo json_encode(['status' => 'error', 'message' => 'Ticket ID is required']);
    exit;
}

try {
    // Get ticket details
    $stmt = $pdo->prepare("
        SELECT 
            t.*,
            e.title as event_title,
            e.event_date,
            e.event_time,
            e.venue,
            u.name as user_name,
            u.email as user_email,
            tt.name as ticket_type_name
        FROM tickets t
        LEFT JOIN events e ON t.event_id = e.id
        LEFT JOIN users u ON t.user_id = u.id
        LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
        WHERE t.id = ?
    ");
    $stmt->execute([$ticket_id]);
    $ticket = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$ticket) {
        echo json_encode(['status' => 'error', 'message' => 'Ticket not found']);
        exit;
    }

    // Get sub-events with registration status
    $stmt = $pdo->prepare("
        SELECT 
            s.*,
            (SELECT COUNT(*) FROM sub_event_registrations WHERE sub_event_id = s.id AND status = 'approved') as total_registered,
            (SELECT COUNT(*) FROM sub_event_registrations WHERE sub_event_id = s.id AND user_id = ? AND status = 'approved') as user_registered,
            (SELECT id FROM sub_event_registrations WHERE sub_event_id = s.id AND user_id = ? AND status = 'approved') as registration_id
        FROM sub_events s
        WHERE s.parent_event_id = ?
        ORDER BY s.start_time ASC
    ");
    $stmt->execute([$ticket['user_id'], $ticket['user_id'], $ticket['event_id']]);
    $sub_events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'ticket' => $ticket,
        'sub_events' => $sub_events
    ]);

} catch (PDOException $e) {
    error_log("Get Ticket With Sub-Events Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>