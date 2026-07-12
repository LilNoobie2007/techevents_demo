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

$email = $data['email'] ?? '';
$org_code = $data['org_code'] ?? '';

error_log("Checking existing subadmin - Email: $email, Org Code: $org_code");

if (empty($email) || empty($org_code)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email and organization code are required'
    ]);
    exit;
}

try {
    // Check if user exists in users table
    $stmt = $pdo->prepare("SELECT id, name, email FROM users WHERE email = ? AND status = 'active'");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode([
            'status' => 'error',
            'message' => 'No registered user found with this email. Please sign up first.'
        ]);
        exit;
    }

    // Check if sub admin exists with this email and org_code
    $stmt = $pdo->prepare("
        SELECT s.*, m.organization_name, m.org_code 
        FROM sub_admins s
        JOIN management m ON s.org_code = m.org_code
        WHERE s.email = ? AND s.org_code = ? AND s.status = 'active'
    ");
    $stmt->execute([$email, $org_code]);
    $subadmin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$subadmin) {
        // Check if exists but not active
        $stmt = $pdo->prepare("
            SELECT s.*, m.organization_name, m.org_code 
            FROM sub_admins s
            JOIN management m ON s.org_code = m.org_code
            WHERE s.email = ? AND s.org_code = ?
        ");
        $stmt->execute([$email, $org_code]);
        $pendingSubadmin = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($pendingSubadmin) {
            if ($pendingSubadmin['status'] === 'pending') {
                echo json_encode([
                    'status' => 'pending',
                    'message' => 'Your sub admin request is pending approval. Please wait for the management to approve your request.',
                    'subadmin' => $pendingSubadmin
                ]);
                exit;
            } else if ($pendingSubadmin['status'] === 'inactive' || $pendingSubadmin['status'] === 'denied') {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Your sub admin request has been denied or deactivated. Please contact the management.'
                ]);
                exit;
            }
        }
        
        echo json_encode([
            'status' => 'error',
            'message' => 'You are not a registered sub admin for this organization. Please register as a new sub admin.'
        ]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Sub admin found',
        'subadmin' => $subadmin,
        'user' => $user
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>