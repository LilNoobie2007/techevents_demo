<?php
// backend/api/events/use_ticket.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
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
$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;
$user_id = isset($data['user_id']) ? intval($data['user_id']) : 0;

if (!$ticket_id || !$event_id || !$user_id) {
    echo json_encode(['status' => 'error', 'message' => 'Missing required fields']);
    exit;
}

try {
    $pdo->beginTransaction();
    
    // Check if ticket is valid
    $stmt = $pdo->prepare("
        SELECT * FROM tickets 
        WHERE id = ? AND event_id = ? AND user_id = ?
        FOR UPDATE
    ");
    $stmt->execute([$ticket_id, $event_id, $user_id]);
    $ticket = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$ticket) {
        throw new Exception('Ticket not found');
    }
    
    if ($ticket['used']) {
        throw new Exception('Ticket already used');
    }
    
    if ($ticket['expired']) {
        throw new Exception('Ticket has expired');
    }
    
    // Mark ticket as used
    $stmt = $pdo->prepare("
        UPDATE tickets 
        SET used = 1, used_at = NOW() 
        WHERE id = ?
    ");
    $stmt->execute([$ticket_id]);
    
    // Get remaining entries count
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as remaining 
        FROM tickets 
        WHERE event_id = ? AND user_id = ? AND used = 0 AND expired = 0
    ");
    $stmt->execute([$event_id, $user_id]);
    $remaining = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $pdo->commit();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Ticket used successfully',
        'remaining_entries' => $remaining['remaining'] ?? 0
    ]);
    
} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
} catch (PDOException $e) {
    $pdo->rollBack();
    error_log("Use Ticket Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>