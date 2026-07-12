<?php
// backend/api/events/get_user_tickets.php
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

$event_id = isset($_GET['event_id']) ? intval($_GET['event_id']) : 0;
$user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;

if (!$event_id || !$user_id) {
    echo json_encode(['status' => 'error', 'message' => 'Event ID and User ID are required']);
    exit;
}

try {
    // Check if tickets table exists and has required columns
    $stmt = $pdo->query("SHOW COLUMNS FROM tickets");
    $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    // Build query based on available columns
    $selectFields = "t.id, t.price, t.purchase_date, t.used";
    
    if (in_array('ticket_number', $columns)) {
        $selectFields .= ", t.ticket_number";
    }
    if (in_array('selected_date', $columns)) {
        $selectFields .= ", t.selected_date";
    }
    if (in_array('expired', $columns)) {
        $selectFields .= ", t.expired";
    }
    if (in_array('used_at', $columns)) {
        $selectFields .= ", t.used_at";
    }
    
    // Get ticket type info if ticket_type_id exists
    if (in_array('ticket_type_id', $columns)) {
        $selectFields .= ", tt.name as type_name, tt.type as ticket_type, tt.description as ticket_description";
        $joinClause = "LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id";
    } else {
        $joinClause = "";
    }
    
    $sql = "
        SELECT $selectFields
        FROM tickets t
        $joinClause
        WHERE t.event_id = ? AND t.user_id = ?
        ORDER BY t.purchase_date DESC
    ";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$event_id, $user_id]);
    $tickets = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Mark tickets as expired if event date has passed
    $stmt = $pdo->prepare("SELECT event_date FROM events WHERE id = ?");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($event && strtotime($event['event_date']) < time()) {
        foreach ($tickets as &$ticket) {
            if (!$ticket['used'] && (!isset($ticket['expired']) || !$ticket['expired'])) {
                if (in_array('expired', $columns)) {
                    $stmt = $pdo->prepare("UPDATE tickets SET expired = 1 WHERE id = ?");
                    $stmt->execute([$ticket['id']]);
                    $ticket['expired'] = 1;
                }
            }
        }
    }
    
    echo json_encode([
        'status' => 'success',
        'tickets' => $tickets,
        'count' => count($tickets)
    ]);
    
} catch (PDOException $e) {
    error_log("Get User Tickets Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>