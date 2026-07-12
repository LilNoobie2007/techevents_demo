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

$management_id = $data['management_id'] ?? '';

if (empty($management_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Management ID is required'
    ]);
    exit;
}

try {
    // Get all sub admins for this management
    $stmt = $pdo->prepare("
        SELECT s.*, u.name as user_name, u.email as user_email, u.profile_photo, u.mobile as user_mobile
        FROM sub_admins s
        LEFT JOIN users u ON s.user_id = u.id
        WHERE s.org_code = (SELECT org_code FROM management WHERE id = ?)
        ORDER BY 
            CASE s.status 
                WHEN 'pending' THEN 1 
                WHEN 'active' THEN 2 
                WHEN 'inactive' THEN 3 
                ELSE 4 
            END,
            s.created_at DESC
    ");
    $stmt->execute([$management_id]);
    $subadmins = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Count by status
    $pending = 0;
    $active = 0;
    $inactive = 0;
    foreach ($subadmins as $s) {
        if ($s['status'] === 'pending') $pending++;
        else if ($s['status'] === 'active') $active++;
        else if ($s['status'] === 'inactive') $inactive++;
    }

    echo json_encode([
        'status' => 'success',
        'count' => count($subadmins),
        'pending' => $pending,
        'active' => $active,
        'inactive' => $inactive,
        'subadmins' => $subadmins
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>