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

$subadmin_id = $data['subadmin_id'] ?? '';
$management_id = $data['management_id'] ?? '';
$action = $data['action'] ?? ''; // 'activate', 'inactivate', 'remove'

if (empty($subadmin_id) || empty($management_id) || empty($action)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Subadmin ID, Management ID and action are required'
    ]);
    exit;
}

// Validate action
if (!in_array($action, ['activate', 'inactivate', 'remove'])) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid action. Allowed: activate, inactivate, remove'
    ]);
    exit;
}

try {
    // Verify this subadmin belongs to this management
    $stmt = $pdo->prepare("
        SELECT s.*, m.organization_name 
        FROM sub_admins s
        JOIN management m ON s.org_code = m.org_code
        WHERE s.id = ? AND m.id = ?
    ");
    $stmt->execute([$subadmin_id, $management_id]);
    $subadmin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$subadmin) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Subadmin not found or not associated with this management'
        ]);
        exit;
    }

    // Determine new status
    $newStatus = '';
    $message = '';
    
    switch ($action) {
        case 'activate':
            $newStatus = 'active';
            $message = 'Sub admin activated successfully';
            break;
        case 'inactivate':
            $newStatus = 'inactive';
            $message = 'Sub admin deactivated successfully';
            break;
        case 'remove':
            // Delete the sub admin
            $stmt = $pdo->prepare("DELETE FROM sub_admins WHERE id = ?");
            $stmt->execute([$subadmin_id]);
            
            echo json_encode([
                'status' => 'success',
                'message' => 'Sub admin removed successfully'
            ]);
            exit;
    }

    // Update status
    $stmt = $pdo->prepare("UPDATE sub_admins SET status = ?, updated_at = NOW() WHERE id = ?");
    $stmt->execute([$newStatus, $subadmin_id]);

    echo json_encode([
        'status' => 'success',
        'message' => $message,
        'subadmin' => $subadmin
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>