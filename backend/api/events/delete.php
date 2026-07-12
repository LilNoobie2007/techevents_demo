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

// Database configuration
$host = 'localhost';
$dbname = 'campus_vibe';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_unicode_ci'");
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

// Get POST data
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$event_id = $data['event_id'] ?? '';
$user_id = $data['user_id'] ?? '';
$user_type = $data['user_type'] ?? 'management';

error_log("Delete Event - Event ID: $event_id, User ID: $user_id, User Type: $user_type");

if (empty($event_id) || empty($user_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Event ID and User ID are required'
    ]);
    exit;
}

try {
    // Get event details
    $stmt = $pdo->prepare("SELECT created_by, created_by_type, org_code FROM events WHERE id = ?");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Event not found'
        ]);
        exit;
    }

    $canDelete = false;

    // ✅ Case 1: User is the creator of the event
    if ($event['created_by'] == $user_id && $event['created_by_type'] === $user_type) {
        $canDelete = true;
        error_log("✅ User is the creator of this event");
    }

    // ✅ Case 2: User is a management user and the event belongs to their organization
    if ($user_type === 'management') {
        // Get the management user's org_code
        $stmt = $pdo->prepare("SELECT org_code FROM management WHERE id = ?");
        $stmt->execute([$user_id]);
        $management = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($management && $management['org_code'] === $event['org_code']) {
            $canDelete = true;
            error_log("✅ Management user can delete event in their organization");
        }
    }

    // ✅ Case 3: User is a sub admin and the event belongs to their organization
    if ($user_type === 'sub_admin') {
        // Get the sub admin's org_code
        $stmt = $pdo->prepare("SELECT org_code FROM sub_admins WHERE id = ?");
        $stmt->execute([$user_id]);
        $subAdmin = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($subAdmin && $subAdmin['org_code'] === $event['org_code']) {
            $canDelete = true;
            error_log("✅ Sub Admin user can delete event in their organization");
        }
    }

    if (!$canDelete) {
        error_log("❌ User does not have permission to delete this event");
        echo json_encode([
            'status' => 'error',
            'message' => 'You do not have permission to delete this event'
        ]);
        exit;
    }

    // Delete the event
    $stmt = $pdo->prepare("DELETE FROM events WHERE id = ?");
    $stmt->execute([$event_id]);

    error_log("✅ Event deleted successfully: ID $event_id");

    echo json_encode([
        'status' => 'success',
        'message' => 'Event deleted successfully'
    ]);

} catch (PDOException $e) {
    error_log("Delete Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to delete event: ' . $e->getMessage()
    ]);
}
?>