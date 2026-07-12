<?php
// backend/api/events/get_single.php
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

$event_id = isset($_GET['event_id']) ? $_GET['event_id'] : '';
if (empty($event_id)) {
    $event_id = isset($_POST['event_id']) ? $_POST['event_id'] : '';
}

if (empty($event_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Event ID is required'
    ]);
    exit;
}

try {
    // Get event details
    $stmt = $pdo->prepare("
        SELECT 
            e.id,
            e.title,
            e.description,
            e.category,
            e.event_date,
            e.event_time,
            e.venue,
            e.venue_address,
            e.venue_map_link,
            e.capacity,
            e.image_url,
            e.created_by,
            e.created_by_type,
            e.org_code,
            e.status,
            e.is_paid,
            e.ticket_price,
            e.organizer_name,
            e.speakers,
            e.agenda,
            e.rules,
            e.refund_policy,
            e.visibility,
            e.is_featured,
            e.color_theme,
            e.registration_deadline,
            e.end_date,
            e.end_time,
            e.room_hall,
            e.parking_info,
            e.min_attendees,
            e.max_free_tickets,
            e.event_website,
            e.hashtag,
            e.booked_seats,
            e.sub_events_count,
            e.created_at,
            e.updated_at,
            m.name as created_by_name,
            m.organization_name
        FROM events e
        LEFT JOIN management m ON e.created_by = m.id
        WHERE e.id = ? AND e.status != 'deleted'
    ");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Event not found'
        ]);
        exit;
    }

    // Get ticket types
    $stmt = $pdo->prepare("
        SELECT * FROM ticket_types 
        WHERE event_id = ? AND status = 'active'
        ORDER BY price ASC
    ");
    $stmt->execute([$event_id]);
    $ticket_types = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $event['ticket_types'] = $ticket_types;

    // Get registration count
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count FROM registrations 
        WHERE event_id = ? AND status = 'approved'
    ");
    $stmt->execute([$event_id]);
    $registrations = $stmt->fetch(PDO::FETCH_ASSOC);
    $event['registered_count'] = $registrations['count'] ?? 0;

    echo json_encode([
        'status' => 'success',
        'event' => $event
    ]);

} catch (PDOException $e) {
    error_log("Get Single Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>