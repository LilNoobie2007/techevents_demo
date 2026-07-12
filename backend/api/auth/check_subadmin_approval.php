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

error_log("Checking approval for Subadmin ID: $subadmin_id");

if (empty($subadmin_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Subadmin ID is required'
    ]);
    exit;
}

try {
    // Check approval status with user and management info
    $stmt = $pdo->prepare("
        SELECT s.*, 
               u.name as user_name, 
               u.email as user_email, 
               u.profile_photo as user_profile_photo,
               m.organization_name, 
               m.org_code,
               m.management_type,
               m.fest_club_name
        FROM sub_admins s
        LEFT JOIN users u ON s.user_id = u.id
        LEFT JOIN management m ON s.org_code = m.org_code
        WHERE s.id = ?
    ");
    $stmt->execute([$subadmin_id]);
    $subadmin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$subadmin) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Subadmin not found'
        ]);
        exit;
    }

    error_log("Subadmin Status: " . $subadmin['status']);

    echo json_encode([
        'status' => 'success',
        'approved' => $subadmin['status'] === 'active',
        'status_text' => $subadmin['status'],
        'message' => $subadmin['status'] === 'active' ? 'Account is approved' : 'Account pending approval',
        'subadmin' => $subadmin
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>