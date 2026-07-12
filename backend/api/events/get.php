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

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$user_id = $data['user_id'] ?? '';
$user_type = $data['user_type'] ?? 'management';

if (empty($user_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'User ID is required'
    ]);
    exit;
}

try {
    $org_code = '';
    $user_name = '';
    
    $stmt = $pdo->prepare("SELECT org_code, name FROM management WHERE id = ?");
    $stmt->execute([$user_id]);
    $userData = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($userData) {
        $org_code = $userData['org_code'];
        $user_name = $userData['name'];
    } else {
        $stmt = $pdo->prepare("SELECT org_code, name FROM sub_admins WHERE id = ?");
        $stmt->execute([$user_id]);
        $userData = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($userData) {
            $org_code = $userData['org_code'];
            $user_name = $userData['name'];
        }
    }

    if (empty($org_code)) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Organization code not found'
        ]);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT e.*, 
               e.sub_events_count as sub_events_count,
               e.sub_events_count > 0 as has_sub_events
        FROM events e
        WHERE e.org_code = ?
        ORDER BY e.created_at DESC
    ");
    $stmt->execute([$org_code]);
    $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'events' => $events,
        'total' => count($events)
    ]);

} catch (PDOException $e) {
    error_log("Get Events Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>