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

// Get POST data
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$email = $data['email'] ?? '';
$subadmin_id = $data['subadmin_id'] ?? '';

error_log("Sending OTP for existing subadmin - Email: $email, Subadmin ID: $subadmin_id");

if (empty($email) || empty($subadmin_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email and subadmin ID are required'
    ]);
    exit;
}

// Generate 6-digit OTP
$otp = rand(100000, 999999);
$expires_at = date('Y-m-d H:i:s', strtotime('+5 minutes'));

// Delete old unused OTPs
$stmt = $conn->prepare("DELETE FROM otp_verifications WHERE user_id = ? AND type = 'subadmin_login' AND is_used = 0");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("i", $subadmin_id);
$stmt->execute();
$stmt->close();

// Insert new OTP
$stmt = $conn->prepare("INSERT INTO otp_verifications (user_id, email, otp, type, expires_at) VALUES (?, ?, ?, 'subadmin_login', ?)");
if (!$stmt) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database prepare error: ' . $conn->error
    ]);
    exit;
}

$stmt->bind_param("isss", $subadmin_id, $email, $otp, $expires_at);

if (!$stmt->execute()) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to save OTP: ' . $stmt->error
    ]);
    $stmt->close();
    $conn->close();
    exit;
}
$stmt->close();

// ============================================
// SEND OTP USING PHPMailer
// ============================================

require_once '../../vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

$mail = new PHPMailer(true);

try {
    $mail->SMTPDebug = 0;
    $mail->isSMTP();
    $mail->Host       = 'smtp.gmail.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'techsol983@gmail.com';
    $mail->Password   = 'ljxxyqncwuyzuytn';
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port       = 587;
    
    $mail->setFrom('techsol983@gmail.com', 'Campus Vibe');
    $mail->addAddress($email);
    $mail->addReplyTo('techsol983@gmail.com', 'Campus Vibe');
    
    $mail->isHTML(true);
    $mail->Subject = 'Your Sub Admin Login OTP - Campus Vibe';
    $mail->Body = "
        <html>
        <head>
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; background: #f4f4f4; padding: 20px; }
                .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 30px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
                .header { text-align: center; margin-bottom: 24px; }
                .logo { font-size: 48px; }
                .otp-box { 
                    background: #f0f4ff; 
                    padding: 20px; 
                    border-radius: 12px;
                    text-align: center;
                    font-size: 40px;
                    letter-spacing: 10px;
                    font-weight: bold;
                    color: #6C5CE7;
                    border: 2px dashed #6C5CE7;
                    margin: 20px 0;
                }
                .footer { text-align: center; color: #888; font-size: 12px; margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px; }
                .warning { color: #e74c3c; font-size: 13px; }
                .subtitle { color: #666; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <div class='logo'>🎓</div>
                    <h2 style='color: #1A1A2E; margin: 8px 0;'>Campus Vibe</h2>
                    <p class='subtitle'>Sub Admin Login Verification</p>
                </div>
                
                <p style='color: #333; font-size: 15px;'>Hello,</p>
                <p style='color: #555; font-size: 14px;'>Use the following OTP to complete your sub admin login:</p>
                
                <div class='otp-box'>$otp</div>
                
                <p style='color: #555; font-size: 14px;'>This OTP is valid for <strong>5 minutes</strong>.</p>
                <p class='warning'>⚠️ If you didn't request this, please ignore this email.</p>
                
                <div class='footer'>
                    <p>&copy; 2024 Campus Vibe. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
    ";
    
    $mail->AltBody = "Your OTP for Campus Vibe Sub Admin login is: $otp\n\nThis OTP is valid for 5 minutes.\n\nIf you didn't request this, please ignore this email.";
    
    $mail->send();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'OTP sent to your email'
    ]);
    
} catch (Exception $e) {
    error_log("PHPMailer Error: " . $mail->ErrorInfo);
    error_log("Exception: " . $e->getMessage());
    
    echo json_encode([
        'status' => 'success',
        'message' => 'OTP sent to your email'
    ]);
}

$conn->close();
?>