<?php
// backend/api/events/purchase_ticket.php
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

$event_id = isset($data['event_id']) ? intval($data['event_id']) : 0;
$user_id = isset($data['user_id']) ? intval($data['user_id']) : 0;
$ticket_type_id = isset($data['ticket_type_id']) ? intval($data['ticket_type_id']) : 0;
$quantity = isset($data['quantity']) ? intval($data['quantity']) : 1;
$selected_date = isset($data['selected_date']) ? $data['selected_date'] : null;
$total_amount = isset($data['total_amount']) ? floatval($data['total_amount']) : 0;

if (!$event_id || !$user_id || !$ticket_type_id) {
    echo json_encode(['status' => 'error', 'message' => 'Missing required fields']);
    exit;
}

try {
    $pdo->beginTransaction();
    
    // Get ticket type
    $stmt = $pdo->prepare("
        SELECT * FROM ticket_types 
        WHERE id = ? AND event_id = ? AND status = 'active'
        FOR UPDATE
    ");
    $stmt->execute([$ticket_type_id, $event_id]);
    $ticket_type = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$ticket_type) {
        throw new Exception('Ticket type not found');
    }
    
    if ($ticket_type['available_quantity'] < $quantity) {
        throw new Exception('Insufficient tickets available. Only ' . $ticket_type['available_quantity'] . ' left.');
    }
    
    // Check event capacity
    $stmt = $pdo->prepare("
        SELECT capacity, booked_seats
        FROM events WHERE id = ?
    ");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($event['booked_seats'] + $quantity > $event['capacity']) {
        throw new Exception('Event capacity exceeded. Only ' . ($event['capacity'] - $event['booked_seats']) . ' spots left.');
    }
    
    // Check user's existing tickets for this ticket type
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count FROM tickets 
        WHERE event_id = ? AND user_id = ? AND ticket_type_id = ? AND used = 0 AND expired = 0
    ");
    $stmt->execute([$event_id, $user_id, $ticket_type_id]);
    $user_tickets = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $max_per_ticket_type = $ticket_type['max_purchase_per_user'] ?? 5;
    if ($user_tickets['count'] + $quantity > $max_per_ticket_type) {
        throw new Exception("You can only purchase up to {$max_per_ticket_type} tickets of this type. You already have {$user_tickets['count']}.");
    }
    
    // Generate ticket numbers and insert
    $ticket_numbers = [];
    $ticket_ids = [];
    
    for ($i = 0; $i < $quantity; $i++) {
        $ticket_number = 'TKT-' . date('Y') . '-' . str_pad($event_id, 4, '0', STR_PAD_LEFT) . 
                         '-' . str_pad(rand(10000, 99999), 5, '0', STR_PAD_LEFT);
        
        $stmt = $pdo->prepare("
            INSERT INTO tickets (
                event_id, user_id, ticket_type_id, ticket_number, 
                selected_date, price, purchase_date, used, expired
            ) VALUES (?, ?, ?, ?, ?, ?, NOW(), 0, 0)
        ");
        $stmt->execute([
            $event_id,
            $user_id,
            $ticket_type_id,
            $ticket_number,
            $selected_date,
            $ticket_type['price']
        ]);
        
        $ticket_id = $pdo->lastInsertId();
        $ticket_ids[] = $ticket_id;
        $ticket_numbers[] = $ticket_number;
    }
    
    // Update ticket type available quantity
    $stmt = $pdo->prepare("
        UPDATE ticket_types 
        SET available_quantity = available_quantity - ? 
        WHERE id = ?
    ");
    $stmt->execute([$quantity, $ticket_type_id]);
    
    // Update event booked seats
    $stmt = $pdo->prepare("
        UPDATE events 
        SET booked_seats = booked_seats + ? 
        WHERE id = ?
    ");
    $stmt->execute([$quantity, $event_id]);
    
    // Create or update registration
    $stmt = $pdo->prepare("
        INSERT INTO registrations (
            event_id, user_id, status, registration_date, 
            ticket_count, total_amount
        ) VALUES (?, ?, 'approved', NOW(), ?, ?)
        ON DUPLICATE KEY UPDATE 
            ticket_count = ticket_count + VALUES(ticket_count),
            total_amount = total_amount + VALUES(total_amount)
    ");
    $stmt->execute([$event_id, $user_id, $quantity, $total_amount]);
    
    $pdo->commit();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Tickets purchased successfully',
        'ticket_numbers' => $ticket_numbers,
        'ticket_ids' => $ticket_ids,
        'total_amount' => $total_amount,
        'quantity' => $quantity
    ]);
    
} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
} catch (PDOException $e) {
    $pdo->rollBack();
    error_log("Purchase Ticket Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>