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

$user_id = $data['user_id'] ?? '';

if (empty($user_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'User ID is required'
    ]);
    exit;
}

try {
    // Get sub admin profile with management info
    $stmt = $pdo->prepare("
        SELECT 
            s.id as subadmin_id,
            s.name,
            s.email,
            s.sub_admin_role as role,
            s.org_code,
            s.id_card_path,
            s.status,
            s.created_at,
            s.updated_at,
            s.last_login,
            m.organization_name,
            m.management_type,
            m.fest_club_name,
            m.profile_photo as management_profile_photo,
            m.id as management_id,
            m.name as management_name
        FROM sub_admins s
        LEFT JOIN management m ON s.org_code = m.org_code
        WHERE s.id = ?
    ");
    $stmt->execute([$user_id]);
    $profile = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$profile) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Sub admin profile not found'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'profile' => $profile
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>