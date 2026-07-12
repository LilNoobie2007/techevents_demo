<?php
// backend/api/events/get_event_details.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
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

$event_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$event_id) {
    echo json_encode(['status' => 'error', 'message' => 'Event ID is required']);
    exit;
}

try {
    // Get event details with all fields
    $stmt = $pdo->prepare("
        SELECT e.*, 
               u.name as creator_name,
               u.organization_name
        FROM events e
        LEFT JOIN management u ON e.created_by = u.id
        WHERE e.id = ? AND e.status != 'deleted'
    ");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        echo json_encode(['status' => 'error', 'message' => 'Event not found']);
        exit;
    }

    // Get ticket types with their individual limits
    $stmt = $pdo->prepare("
        SELECT * FROM ticket_types 
        WHERE event_id = ? AND status = 'active'
        ORDER BY price ASC
    ");
    $stmt->execute([$event_id]);
    $ticket_types = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Get sub-events
    $stmt = $pdo->prepare("
        SELECT * FROM sub_events 
        WHERE parent_event_id = ? 
        ORDER BY start_time ASC
    ");
    $stmt->execute([$event_id]);
    $sub_events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Get registration count
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count FROM registrations 
        WHERE event_id = ? AND status = 'approved'
    ");
    $stmt->execute([$event_id]);
    $registrations = $stmt->fetch(PDO::FETCH_ASSOC);
    $event['registered_count'] = $registrations['count'];

    // Get user's purchased tickets for this event
    $user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;
    $user_tickets_count = 0;
    if ($user_id) {
        $stmt = $pdo->prepare("
            SELECT COUNT(*) as count FROM tickets 
            WHERE event_id = ? AND user_id = ? AND used = 0
        ");
        $stmt->execute([$event_id, $user_id]);
        $tickets = $stmt->fetch(PDO::FETCH_ASSOC);
        $user_tickets_count = $tickets['count'] ?? 0;
    }
    
    $event['user_tickets_count'] = $user_tickets_count;

    echo json_encode([
        'status' => 'success',
        'event' => $event,
        'ticket_types' => $ticket_types,
        'sub_events' => $sub_events,
        'max_tickets_per_user' => $event['max_tickets_per_user'] // Send to frontend
    ]);

} catch (PDOException $e) {
    error_log("Get Event Details Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>