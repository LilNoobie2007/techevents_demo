<?php
// backend/api/tickets/book.php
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
$name = isset($data['name']) ? trim($data['name']) : '';
$email = isset($data['email']) ? trim($data['email']) : '';

if (!$event_id || empty($name) || empty($email)) {
    echo json_encode(['status' => 'error', 'message' => 'Event ID, Name and Email are required']);
    exit;
}

try {
    $pdo->beginTransaction();

    // Check if already registered for this event
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count FROM tickets 
        WHERE event_id = ? AND user_email = ?
    ");
    $stmt->execute([$event_id, $email]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($existing['count'] > 0) {
        $stmt = $pdo->prepare("SELECT id, ticket_code FROM tickets WHERE event_id = ? AND user_email = ? LIMIT 1");
        $stmt->execute([$event_id, $email]);
        $existingTicket = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'status' => 'success',
            'message' => 'Already registered',
            'ticket_id' => $existingTicket['id'] ?? null,
            'ticket_code' => $existingTicket['ticket_code'] ?? null,
            'already_registered' => true
        ]);
        exit;
    }

    // Check event capacity
    $stmt = $pdo->prepare("
        SELECT capacity, booked_seats, is_paid, max_free_tickets 
        FROM events WHERE id = ?
    ");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        throw new Exception('Event not found');
    }

    if ($event['booked_seats'] >= $event['capacity']) {
        throw new Exception('Event is full');
    }

    // Check if user exists in users table
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        $stmt = $pdo->prepare("
            INSERT INTO users (name, email, created_at) 
            VALUES (?, ?, NOW())
        ");
        $stmt->execute([$name, $email]);
        $user_id = $pdo->lastInsertId();
    } else {
        $user_id = $user['id'];
    }

    // Generate ticket code
    $ticket_code = 'FREE-' . date('Y') . '-' . str_pad($event_id, 4, '0', STR_PAD_LEFT) . 
                   '-' . str_pad(rand(10000, 99999), 5, '0', STR_PAD_LEFT);

    // ✅ Insert ticket with your table structure
    $stmt = $pdo->prepare("
        INSERT INTO tickets (
            event_id, 
            user_id, 
            user_email, 
            user_name, 
            ticket_code, 
            created_at
        ) VALUES (?, ?, ?, ?, ?, NOW())
    ");
    $stmt->execute([
        $event_id,
        $user_id,
        $email,
        $name,
        $ticket_code
    ]);
    
    $ticket_id = $pdo->lastInsertId();

    // Update booked seats
    $stmt = $pdo->prepare("
        UPDATE events SET booked_seats = booked_seats + 1 WHERE id = ?
    ");
    $stmt->execute([$event_id]);

    $pdo->commit();

    echo json_encode([
        'status' => 'success',
        'message' => 'Registration successful',
        'ticket_id' => $ticket_id,
        'ticket_code' => $ticket_code,
        'user_name' => $name,
        'user_email' => $email
    ]);

} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
} catch (PDOException $e) {
    $pdo->rollBack();
    error_log("Book Ticket Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>