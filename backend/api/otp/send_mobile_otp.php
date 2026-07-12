<?php
// backend/api/otp/send_mobile_otp.php - Send Mobile OTP

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once '../../config/db.php';
require_once '../../includes/functions.php';

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);
$mobile = $data['mobile'] ?? '';

// Validate mobile
if (empty($mobile) || !validateMobile($mobile)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Please enter a valid 10-digit mobile number'
    ]);
    exit;
}

// Generate 6-digit OTP
$otp = rand(100000, 999999);
$expiry = date('Y-m-d H:i:s', strtotime('+5 minutes'));

// Check if mobile exists
$stmt = $conn->prepare("SELECT id FROM mobile_otp WHERE mobile = ?");
$stmt->bind_param("s", $mobile);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    // Update existing OTP
    $stmt = $conn->prepare("UPDATE mobile_otp SET otp = ?, expiry = ?, is_verified = 0, attempts = 0 WHERE mobile = ?");
    $stmt->bind_param("sss", $otp, $expiry, $mobile);
} else {
    // Insert new OTP
    $stmt = $conn->prepare("INSERT INTO mobile_otp (mobile, otp, expiry) VALUES (?, ?, ?)");
    $stmt->bind_param("sss", $mobile, $otp, $expiry);
}

if ($stmt->execute()) {
    // Return OTP for testing (REMOVE IN PRODUCTION)
    echo json_encode([
        'status' => 'success',
        'message' => 'OTP sent successfully',
        'data' => [
            'otp' => $otp,
            'mobile' => $mobile
        ]
    ]);
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to send OTP: ' . $conn->error
    ]);
}

$conn->close();
?>