<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Database connection
$host = 'localhost';
$dbname = 'campus_vibe';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

$user_id = $_GET['user_id'] ?? $_POST['user_id'] ?? null;

if (empty($user_id)) {
    echo json_encode(['status' => 'error', 'message' => 'User ID is required']);
    exit;
}

try {
    // Get total tickets
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM tickets WHERE user_id = ?");
    $stmt->execute([$user_id]);
    $totalTickets = $stmt->fetch()['total'] ?? 0;

    // Get upcoming events
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as upcoming 
        FROM tickets t
        JOIN events e ON t.event_id = e.id
        WHERE t.user_id = ? AND e.event_date >= CURDATE()
    ");
    $stmt->execute([$user_id]);
    $upcomingEvents = $stmt->fetch()['upcoming'] ?? 0;

    // Get events attended (past events)
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as attended 
        FROM tickets t
        JOIN events e ON t.event_id = e.id
        WHERE t.user_id = ? AND e.event_date < CURDATE()
    ");
    $stmt->execute([$user_id]);
    $eventsAttended = $stmt->fetch()['attended'] ?? 0;

    echo json_encode([
        'status' => 'success',
        'stats' => [
            'totalTickets' => (int)$totalTickets,
            'upcomingEvents' => (int)$upcomingEvents,
            'eventsAttended' => (int)$eventsAttended
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to fetch stats: ' . $e->getMessage()
    ]);
}
?>