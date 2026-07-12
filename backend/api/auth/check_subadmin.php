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

$conn = new mysqli($host, $username, $password, $dbname);

if ($conn->connect_error) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $conn->connect_error
    ]);
    exit;
}

$conn->set_charset("utf8mb4");

// Get POST data - Handle both JSON and FormData
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// If JSON decode failed or no data, use $_POST (for FormData)
if (empty($data) || !is_array($data)) {
    $email = isset($_POST['email']) ? trim($_POST['email']) : '';
    $org_code = isset($_POST['org_code']) ? trim($_POST['org_code']) : '';
    $name = isset($_POST['name']) ? trim($_POST['name']) : '';
    $role = isset($_POST['role']) ? trim($_POST['role']) : '';
    
    // Fallback for 'college_code'
    if (empty($org_code) && isset($_POST['college_code'])) {
        $org_code = trim($_POST['college_code']);
    }
} else {
    // JSON data
    $email = isset($data['email']) ? trim($data['email']) : '';
    $org_code = isset($data['org_code']) ? trim($data['org_code']) : '';
    $name = isset($data['name']) ? trim($data['name']) : '';
    $role = isset($data['role']) ? trim($data['role']) : '';
    
    // Fallback for 'college_code'
    if (empty($org_code) && isset($data['college_code'])) {
        $org_code = trim($data['college_code']);
    }
}

error_log("Checking sub admin - Email: $email, Org Code: $org_code, Name: $name, Role: $role");

if (empty($email) || empty($org_code)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email and organization code are required'
    ]);
    exit;
}

// STEP 1: Verify if the organization code exists in management table
$stmt = $conn->prepare("SELECT id, organization_name, name as management_name, org_code FROM management WHERE org_code = ? AND status = 'active'");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("s", $org_code);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid organization code. Please check with your administrator.'
    ]);
    exit;
}

$management = $result->fetch_assoc();
$stmt->close();

// STEP 2: Check if user exists in users table
$stmt = $conn->prepare("SELECT id, name, email FROM users WHERE email = ? AND status = 'active'");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        'status' => 'error',
        'message' => 'No registered user found with this email. Please sign up first.'
    ]);
    exit;
}

$user = $result->fetch_assoc();
$stmt->close();

// STEP 3: Check if sub admin record already exists
$stmt = $conn->prepare("SELECT id, name, email, org_code, sub_admin_role, id_card_path, status, created_at, user_id FROM sub_admins WHERE email = ? AND org_code = ?");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("ss", $email, $org_code);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $subadmin = $result->fetch_assoc();
    $stmt->close();
    
    if ($subadmin['status'] === 'inactive' || $subadmin['status'] === 'denied') {
        echo json_encode([
            'status' => 'error',
            'message' => 'Your sub admin request has been denied by the administrator.'
        ]);
        exit;
    }
    
    if ($subadmin['status'] === 'active') {
        echo json_encode([
            'status' => 'success',
            'message' => 'Account is already approved',
            'subadmin' => $subadmin,
            'management' => $management,
            'user' => $user
        ]);
        exit;
    }
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Account found. Please verify OTP to check approval status.',
        'subadmin' => $subadmin,
        'management' => $management,
        'user' => $user
    ]);
    exit;
}
$stmt->close();

// STEP 4: Create new sub admin request
if (empty($name) || empty($role)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Name and role are required to create a sub admin request.'
    ]);
    exit;
}

// Handle ID card upload from FormData
$id_card_path = null;
if (isset($_FILES['id_card']) && $_FILES['id_card']['error'] === UPLOAD_ERR_OK) {
    $uploadDir = '../../uploads/id_cards/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    $extension = strtolower(pathinfo($_FILES['id_card']['name'], PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'pdf'];
    
    if (in_array($extension, $allowedExtensions)) {
        $filename = uniqid() . '.' . $extension;
        $targetPath = $uploadDir . $filename;
        if (move_uploaded_file($_FILES['id_card']['tmp_name'], $targetPath)) {
            $id_card_path = 'uploads/id_cards/' . $filename;
        }
    }
}

// Insert new sub admin request
$stmt = $conn->prepare("INSERT INTO sub_admins (user_id, name, email, org_code, sub_admin_role, id_card_path, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW())");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("isssss", $user['id'], $name, $email, $org_code, $role, $id_card_path);

if ($stmt->execute()) {
    $subadmin_id = $conn->insert_id;
    $stmt->close();
    
    $stmt = $conn->prepare("SELECT id, name, email, org_code, sub_admin_role, id_card_path, status, created_at, user_id FROM sub_admins WHERE id = ?");
    if (!$stmt) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Database prepare error: ' . $conn->error
        ]);
        exit;
    }
    
    $stmt->bind_param("i", $subadmin_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $subadmin = $result->fetch_assoc();
    $stmt->close();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Sub admin request created. Please verify OTP to complete registration.',
        'subadmin' => $subadmin,
        'management' => $management,
        'user' => $user
    ]);
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to create sub admin request: ' . $stmt->error
    ]);
}

$conn->close();
?>