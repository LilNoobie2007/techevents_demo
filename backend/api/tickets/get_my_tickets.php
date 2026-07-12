<?php
// backend/api/tickets/get_my_tickets.php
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

$user_id = isset($data['user_id']) ? intval($data['user_id']) : 0;
$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;
$email = isset($data['email']) ? trim($data['email']) : '';

if (!$user_id && empty($email)) {
    echo json_encode(['status' => 'error', 'message' => 'User ID or Email is required']);
    exit;
}

try {
    $sql = "
        SELECT 
            t.id,
            t.user_name,
            t.user_email,
            t.ticket_code,
            t.s_scanned,
            t.scanned_at,
            t.created_at,
            t.event_id,
            e.title as event_title,
            e.event_date,
            e.event_time,
            e.venue,
            tt.name as ticket_type_name,
            tt.type as ticket_type,
            tt.price
        FROM tickets t
        LEFT JOIN events e ON t.event_id = e.id
        LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
        WHERE 1=1
    ";
    
    $params = [];
    
    if ($user_id > 0) {
        $sql .= " AND t.user_id = ?";
        $params[] = $user_id;
    }
    
    if (!empty($email)) {
        $sql .= " AND t.user_email = ?";
        $params[] = $email;
    }
    
    if ($event_id > 0) {
        $sql .= " AND t.event_id = ?";
        $params[] = $event_id;
    }
    
    $sql .= " ORDER BY t.created_at DESC";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    
    $tickets = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'status' => 'success',
        'tickets' => $tickets,
        'count' => count($tickets)
    ]);
    
} catch (PDOException $e) {
    error_log("Get My Tickets Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>