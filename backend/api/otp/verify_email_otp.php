<?php
// backend/api/otp/verify_email_otp.php - Verify Email OTP

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 0);

require_once '../../config/db.php';
require_once '../../includes/functions.php';

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (empty($data)) {
    $data = $_POST;
}

$email = $data['email'] ?? '';
$otp = $data['otp'] ?? '';

if (empty($email) || empty($otp)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email and OTP are required'
    ]);
    exit;
}

// Check OTP
$stmt = $conn->prepare("
    SELECT id FROM password_resets 
    WHERE email = ? AND otp = ? AND expiry > NOW() AND is_used = 0
");
$stmt->bind_param("ss", $email, $otp);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    // Mark as used
    $updateStmt = $conn->prepare("UPDATE password_resets SET is_used = 1 WHERE email = ?");
    $updateStmt->bind_param("s", $email);
    $updateStmt->execute();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Email verified successfully'
    ]);
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid or expired OTP'
    ]);
}

$conn->close();
?>