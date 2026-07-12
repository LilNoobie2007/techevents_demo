<?php
// backend/api/tickets/check_registration.php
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

$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;
$email = isset($data['email']) ? trim($data['email']) : '';

if (!$event_id || empty($email)) {
    echo json_encode(['status' => 'error', 'message' => 'Event ID and Email are required']);
    exit;
}

try {
    // ✅ Check if user has a ticket for this event
    $stmt = $pdo->prepare("
        SELECT id, user_name, user_email, ticket_code
        FROM tickets 
        WHERE event_id = ? AND user_email = ?
        LIMIT 1
    ");
    $stmt->execute([$event_id, $email]);
    $ticket = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($ticket) {
        echo json_encode([
            'status' => 'success',
            'registered' => true,
            'user_name' => $ticket['user_name'],
            'user_email' => $ticket['user_email'],
            'ticket_code' => $ticket['ticket_code'],
            'booking' => [
                'id' => $ticket['id'],
                'ticket_code' => $ticket['ticket_code']
            ]
        ]);
    } else {
        echo json_encode(['status' => 'success', 'registered' => false]);
    }

} catch (PDOException $e) {
    error_log("Check Registration Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>