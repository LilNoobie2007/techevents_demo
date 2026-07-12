<?php
// backend/api/otp/verify_mobile_otp.php - Verify Mobile OTP

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../config/db.php';
require_once '../../includes/functions.php';

$data = json_decode(file_get_contents('php://input'), true);
$mobile = $data['mobile'] ?? '';
$otp = $data['otp'] ?? '';

if (empty($mobile) || empty($otp)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Mobile number and OTP are required'
    ]);
    exit;
}

if (!validateMobile($mobile)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid mobile number'
    ]);
    exit;
}

// Check OTP
$stmt = $conn->prepare("
    SELECT id, attempts FROM mobile_otp 
    WHERE mobile = ? AND otp = ? AND expiry > NOW() AND is_verified = 0
");
$stmt->bind_param("ss", $mobile, $otp);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();
    
    // Mark as verified
    $updateStmt = $conn->prepare("UPDATE mobile_otp SET is_verified = 1 WHERE mobile = ?");
    $updateStmt->bind_param("s", $mobile);
    $updateStmt->execute();
    
    // Update user's mobile verification status
    $stmt1 = $conn->prepare("UPDATE users SET is_mobile_verified = 1 WHERE mobile = ?");
    $stmt1->bind_param("s", $mobile);
    $stmt1->execute();
    
    $stmt2 = $conn->prepare("UPDATE management SET is_mobile_verified = 1 WHERE mobile = ?");
    $stmt2->bind_param("s", $mobile);
    $stmt2->execute();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Mobile number verified successfully'
    ]);
} else {
    // Increment attempts
    $updateStmt = $conn->prepare("UPDATE mobile_otp SET attempts = attempts + 1 WHERE mobile = ?");
    $updateStmt->bind_param("s", $mobile);
    $updateStmt->execute();
    
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid or expired OTP'
    ]);
}

$conn->close();
?>