<?php
// backend/api/auth/signup.php - User Signup

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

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

// Create connection
$conn = new mysqli($host, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $conn->connect_error
    ]);
    exit;
}

$conn->set_charset("utf8mb4");

// ============================================
// ✅ FIX: Get data from $_POST (for FormData)
// ============================================
$name = isset($_POST['name']) ? trim($_POST['name']) : '';
$email = isset($_POST['email']) ? trim($_POST['email']) : '';
$mobile = isset($_POST['mobile']) ? trim($_POST['mobile']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';
$userType = isset($_POST['user_type']) ? $_POST['user_type'] : 'user';
$managementType = isset($_POST['management_type']) ? $_POST['management_type'] : 'college';
$organizationName = isset($_POST['organization_name']) ? trim($_POST['organization_name']) : '';
$festClubName = isset($_POST['fest_club_name']) ? trim($_POST['fest_club_name']) : '';

// Log for debugging
error_log("📝 Signup Request - Name: $name, Email: $email, Type: $userType");
error_log("📝 POST Data: " . print_r($_POST, true));
error_log("📝 FILES Data: " . print_r($_FILES, true));

// ============================================
// VALIDATION
// ============================================
if (empty($name) || empty($email) || empty($password)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Name, email, and password are required'
    ]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid email address'
    ]);
    exit;
}

if (!empty($mobile) && !preg_match('/^[0-9]{10}$/', $mobile)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid mobile number. Must be 10 digits.'
    ]);
    exit;
}

if (strlen($password) < 6) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Password must be at least 6 characters'
    ]);
    exit;
}

// ============================================
// CHECK IF EMAIL EXISTS
// ============================================
// Check in users table
$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email already registered as a user'
    ]);
    exit;
}

// Check in management table
$stmt = $conn->prepare("SELECT id FROM management WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email already registered as management'
    ]);
    exit;
}

// Check mobile if provided
if (!empty($mobile)) {
    $stmt = $conn->prepare("SELECT id FROM users WHERE mobile = ?");
    $stmt->bind_param("s", $mobile);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Mobile number already registered'
        ]);
        exit;
    }
}

// ============================================
// HASH PASSWORD
// ============================================
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

// ============================================
// HANDLE FILE UPLOADS
// ============================================
$profilePhotoPath = null;
$idCardPath = null;

// Create upload directories if they don't exist
$uploadBaseDir = '../../uploads/';
if (!file_exists($uploadBaseDir)) {
    mkdir($uploadBaseDir, 0777, true);
}

// Profile Photo Upload
if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] === UPLOAD_ERR_OK) {
    $uploadDir = '../../uploads/profiles/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    $fileExtension = strtolower(pathinfo($_FILES['profile_photo']['name'], PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
    
    if (in_array($fileExtension, $allowedExtensions)) {
        $newFileName = uniqid() . '.' . $fileExtension;
        $targetPath = $uploadDir . $newFileName;
        if (move_uploaded_file($_FILES['profile_photo']['tmp_name'], $targetPath)) {
            $profilePhotoPath = 'uploads/profiles/' . $newFileName;
        }
    }
}

// ID Card Upload
if (isset($_FILES['id_card']) && $_FILES['id_card']['error'] === UPLOAD_ERR_OK) {
    $uploadDir = '../../uploads/id_cards/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    $fileExtension = strtolower(pathinfo($_FILES['id_card']['name'], PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'pdf'];
    
    if (in_array($fileExtension, $allowedExtensions)) {
        $newFileName = uniqid() . '.' . $fileExtension;
        $targetPath = $uploadDir . $newFileName;
        if (move_uploaded_file($_FILES['id_card']['tmp_name'], $targetPath)) {
            $idCardPath = 'uploads/id_cards/' . $newFileName;
        }
    }
}

// ============================================
// GENERATE ORGANIZATION CODE (if management)
// ============================================
function generateCollegeCode() {
    $letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $code = '';
    for ($i = 0; $i < 2; $i++) {
        $code .= $letters[rand(0, 25)];
    }
    for ($i = 0; $i < 4; $i++) {
        $code .= rand(0, 9);
    }
    return $code;
}

$orgCode = null;
if ($userType === 'management') {
    $isUnique = false;
    $attempts = 0;
    while (!$isUnique && $attempts < 10) {
        $orgCode = generateCollegeCode();
        $stmt = $conn->prepare("SELECT id FROM management WHERE org_code = ?");
        $stmt->bind_param("s", $orgCode);
        $stmt->execute();
        $result = $stmt->get_result();
        if ($result->num_rows === 0) {
            $isUnique = true;
        }
        $attempts++;
    }
}

// ============================================
// INSERT USER
// ============================================
$status = 'active';

if ($userType === 'user') {
    // Insert into users table
    $stmt = $conn->prepare("
        INSERT INTO users (name, email, mobile, password, profile_photo, id_card_path, status, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    ");
    $stmt->bind_param("sssssss", $name, $email, $mobile, $hashedPassword, $profilePhotoPath, $idCardPath, $status);
    
    if ($stmt->execute()) {
        $userId = $conn->insert_id;
        error_log("✅ User registered: $userId - $email");
        echo json_encode([
            'status' => 'success',
            'message' => 'User registered successfully',
            'data' => [
                'user_id' => $userId,
                'user_type' => 'user',
                'name' => $name,
                'email' => $email
            ]
        ]);
    } else {
        error_log("❌ User registration failed: " . $stmt->error);
        echo json_encode([
            'status' => 'error',
            'message' => 'Registration failed: ' . $stmt->error
        ]);
    }
} else {
    // Insert into management table
    $stmt = $conn->prepare("
        INSERT INTO management 
        (name, email, mobile, password, management_type, organization_name, fest_club_name, profile_photo, id_card_path, org_code, status, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ");
    $stmt->bind_param("sssssssssss", 
        $name, $email, $mobile, $hashedPassword, 
        $managementType, $organizationName, $festClubName, 
        $profilePhotoPath, $idCardPath, $orgCode, $status
    );
    
    if ($stmt->execute()) {
        $userId = $conn->insert_id;
        error_log("✅ Management registered: $userId - $email");
        echo json_encode([
            'status' => 'success',
            'message' => 'Management registered successfully',
            'data' => [
                'user_id' => $userId,
                'user_type' => 'management',
                'org_code' => $orgCode,
                'name' => $name,
                'email' => $email
            ]
        ]);
    } else {
        error_log("❌ Management registration failed: " . $stmt->error);
        echo json_encode([
            'status' => 'error',
            'message' => 'Registration failed: ' . $stmt->error
        ]);
    }
}

$conn->close();
?>