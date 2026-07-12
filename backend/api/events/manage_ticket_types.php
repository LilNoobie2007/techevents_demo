// backend/api/events/manage_ticket_types.php
<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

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

$action = $_GET['action'] ?? '';
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

try {
    switch($action) {
        case 'create':
            // Create ticket type
            $stmt = $pdo->prepare("
                INSERT INTO ticket_types (event_id, name, description, price, type, max_purchase_per_user, available_quantity, features)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['event_id'],
                $data['name'],
                $data['description'] ?? '',
                $data['price'],
                $data['type'] ?? 'daily',
                $data['max_purchase_per_user'] ?? 1,
                $data['available_quantity'] ?? 0,
                json_encode($data['features'] ?? [])
            ]);
            echo json_encode(['status' => 'success', 'message' => 'Ticket type created', 'id' => $pdo->lastInsertId()]);
            break;

        case 'get':
            // Get ticket types for event
            $event_id = $_GET['event_id'] ?? '';
            $stmt = $pdo->prepare("SELECT * FROM ticket_types WHERE event_id = ? AND status = 'active'");
            $stmt->execute([$event_id]);
            $ticketTypes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(['status' => 'success', 'ticket_types' => $ticketTypes]);
            break;

        case 'update':
            // Update ticket type
            $stmt = $pdo->prepare("
                UPDATE ticket_types 
                SET name = ?, description = ?, price = ?, max_purchase_per_user = ?, available_quantity = ?, features = ?
                WHERE id = ?
            ");
            $stmt->execute([
                $data['name'],
                $data['description'] ?? '',
                $data['price'],
                $data['max_purchase_per_user'] ?? 1,
                $data['available_quantity'] ?? 0,
                json_encode($data['features'] ?? []),
                $data['id']
            ]);
            echo json_encode(['status' => 'success', 'message' => 'Ticket type updated']);
            break;

        case 'delete':
            // Delete ticket type
            $stmt = $pdo->prepare("UPDATE ticket_types SET status = 'inactive' WHERE id = ?");
            $stmt->execute([$data['id']]);
            echo json_encode(['status' => 'success', 'message' => 'Ticket type deleted']);
            break;

        default:
            echo json_encode(['status' => 'error', 'message' => 'Invalid action']);
    }
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>