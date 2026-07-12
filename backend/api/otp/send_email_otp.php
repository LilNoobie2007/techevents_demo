<?php
// backend/api/otp/send_email_otp.php - Send Email OTP

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Turn off error display
error_reporting(0);
ini_set('display_errors', 0);

require_once '../../config/db.php';
require_once '../../includes/functions.php';
require_once '../../config/email.php';

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (empty($data)) {
    $data = $_POST;
}

$email = $data['email'] ?? '';

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Please enter a valid email address'
    ]);
    exit;
}

// Generate 6-digit OTP
$otp = rand(100000, 999999);
$expiry = date('Y-m-d H:i:s', strtotime('+5 minutes'));

// Create table if not exists
$conn->query("
    CREATE TABLE IF NOT EXISTS password_resets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(100) NOT NULL,
        otp VARCHAR(6) NOT NULL,
        expiry DATETIME NOT NULL,
        is_used TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_otp (otp)
    )
");

// Save OTP to database
$stmt = $conn->prepare("INSERT INTO password_resets (email, otp, expiry) VALUES (?, ?, ?) 
                        ON DUPLICATE KEY UPDATE otp = ?, expiry = ?, is_used = 0");
$stmt->bind_param("sssss", $email, $otp, $expiry, $otp, $expiry);

if (!$stmt->execute()) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to save OTP'
    ]);
    exit;
}

// Send email
$subject = "🔐 Campus Vibe - Email Verification OTP";

$body = "
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px; }
        .container { max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
        .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #6C5CE7; }
        .logo { font-size: 28px; font-weight: 800; color: #6C5CE7; }
        .otp-box { background: #f8f9fe; padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0; border: 2px dashed #6C5CE7; }
        .otp-code { font-size: 36px; font-weight: 800; color: #6C5CE7; letter-spacing: 8px; }
        .footer { text-align: center; margin-top: 20px; color: #8A8AA8; font-size: 12px; }
        .expiry { color: #FF6B6B; font-weight: 600; }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='logo'>🎓 Campus Vibe</div>
        </div>
        <h2 style='color: #1A1A2E;'>Email Verification</h2>
        <p style='color: #4A4A6A;'>Hello,</p>
        <p style='color: #4A4A6A;'>Your OTP for email verification is:</p>
        <div class='otp-box'>
            <div style='font-size: 14px; color: #8A8AA8; margin-bottom: 8px;'>Verification Code</div>
            <div class='otp-code'>$otp</div>
        </div>
        <p style='color: #4A4A6A;'>This OTP is valid for <span class='expiry'>5 minutes</span>.</p>
        <p style='color: #4A4A6A;'>If you didn't request this, please ignore this email.</p>
        <hr style='border: none; border-top: 1px solid #eee; margin: 20px 0;'>
        <div class='footer'>
            <p>© 2024 Campus Vibe. All rights reserved.</p>
            <p>Made with ❤️ by Kevin Makwana</p>
        </div>
    </div>
</body>
</html>
";

$altBody = "Your Campus Vibe OTP is: $otp\n\nValid for 5 minutes.\n\n© 2024 Campus Vibe";

$result = sendEmail($email, $subject, $body, $altBody);

if ($result['status'] === 'success') {
    echo json_encode([
        'status' => 'success',
        'message' => 'OTP sent to your email'
    ]);
} else {
    echo json_encode([
        'status' => 'success',
        'message' => 'OTP generated (email may have issues)',
        'data' => [
            'otp' => $otp,
            'email' => $email
        ]
    ]);
}

$conn->close();
?>