<?php
// backend/api/auth/login.php - User Login

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once '../../config/db.php';
require_once '../../includes/functions.php';

session_start();

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (empty($data)) {
    $data = $_POST;
}

$loginType = $data['login_type'] ?? 'user';
$email = $data['email'] ?? '';
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email and password are required'
    ]);
    exit;
}

// ============================================
// 1. USER LOGIN
// ============================================
if ($loginType === 'user') {
    $stmt = $conn->prepare("SELECT id, name, email, mobile, password, status, is_mobile_verified, profile_photo FROM users WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        // Check if it's a management account trying to login as user
        $stmt2 = $conn->prepare("SELECT id, name, email FROM management WHERE email = ?");
        $stmt2->bind_param("s", $email);
        $stmt2->execute();
        $result2 = $stmt2->get_result();
        
        if ($result2->num_rows > 0) {
            echo json_encode([
                'status' => 'error',
                'message' => 'This is a management account. Please use Management login.'
            ]);
            exit;
        }
        
        echo json_encode([
            'status' => 'error',
            'message' => 'No account found with this email'
        ]);
        exit;
    }
    
    $user = $result->fetch_assoc();
    
    if ($user['status'] !== 'active') {
        echo json_encode([
            'status' => 'error',
            'message' => 'Account is not active. Please contact support.'
        ]);
        exit;
    }
    
    if (!password_verify($password, $user['password'])) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid password'
        ]);
        exit;
    }
    
    // Update last login
    $updateStmt = $conn->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
    $updateStmt->bind_param("i", $user['id']);
    $updateStmt->execute();
    
    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_type'] = 'user';
    $_SESSION['login_time'] = time();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Login successful',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'mobile' => $user['mobile'],
            'is_mobile_verified' => (bool)$user['is_mobile_verified'],
            'profile_photo' => $user['profile_photo'],
            'role' => 'user',
            'login_type' => 'user',
            'user_type' => 'user'  // ← Important!
        ]
    ]);
    exit;
}

// ============================================
// 2. MANAGEMENT LOGIN
// ============================================
if ($loginType === 'management') {
    $stmt = $conn->prepare("SELECT id, name, email, mobile, password, status, is_mobile_verified, management_type, organization_name, org_code, profile_photo FROM management WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        // Check if it's a user account trying to login as management
        $stmt2 = $conn->prepare("SELECT id, name, email FROM users WHERE email = ?");
        $stmt2->bind_param("s", $email);
        $stmt2->execute();
        $result2 = $stmt2->get_result();
        
        if ($result2->num_rows > 0) {
            echo json_encode([
                'status' => 'error',
                'message' => 'This is a user account. Please use User login.'
            ]);
            exit;
        }
        
        echo json_encode([
            'status' => 'error',
            'message' => 'No management account found with this email'
        ]);
        exit;
    }
    
    $user = $result->fetch_assoc();
    
    if ($user['status'] !== 'active') {
        echo json_encode([
            'status' => 'error',
            'message' => 'Account is not active. Please contact support.'
        ]);
        exit;
    }
    
    if (!password_verify($password, $user['password'])) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid password'
        ]);
        exit;
    }
    
    // Update last login
    $updateStmt = $conn->prepare("UPDATE management SET last_login = NOW() WHERE id = ?");
    $updateStmt->bind_param("i", $user['id']);
    $updateStmt->execute();
    
    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_type'] = 'management';
    $_SESSION['login_time'] = time();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Login successful',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'mobile' => $user['mobile'],
            'is_mobile_verified' => (bool)$user['is_mobile_verified'],
            'management_type' => $user['management_type'],
            'organization_name' => $user['organization_name'],
            'org_code' => $user['org_code'],
            'profile_photo' => $user['profile_photo'],
            'role' => 'management',
            'login_type' => 'management',
            'user_type' => 'management'  // ← Important!
        ]
    ]);
    exit;
}

echo json_encode([
    'status' => 'error',
    'message' => 'Invalid login type'
]);

$conn->close();
?>