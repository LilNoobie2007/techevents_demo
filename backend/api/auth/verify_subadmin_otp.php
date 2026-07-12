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
$otp = $data['otp'] ?? '';
$subadmin_id = $data['subadmin_id'] ?? '';

error_log("========== VERIFY OTP ==========");
error_log("Email: $email");
error_log("OTP Received: $otp");
error_log("Subadmin ID: $subadmin_id");

if (empty($email) || empty($otp) || empty($subadmin_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Email, OTP and subadmin ID are required'
    ]);
    exit;
}

try {
    // Get the latest unused OTP for this user
    $stmt = $pdo->prepare("SELECT * FROM otp_verifications 
                            WHERE user_id = ? 
                            AND type = 'subadmin_login' 
                            AND is_used = 0 
                            ORDER BY id DESC 
                            LIMIT 1");
    $stmt->execute([$subadmin_id]);
    $otpRecord = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$otpRecord) {
        echo json_encode([
            'status' => 'error',
            'message' => 'No valid OTP found. Please request a new one.'
        ]);
        exit;
    }

    // Compare OTP
    if ($otpRecord['otp'] !== $otp) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid OTP. Please check and try again.'
        ]);
        exit;
    }

    // Check if OTP is expired
    $expiresTimestamp = strtotime($otpRecord['expires_at']);
    $currentTimestamp = time();

    if ($expiresTimestamp < $currentTimestamp) {
        echo json_encode([
            'status' => 'error',
            'message' => 'OTP has expired. Please request a new one.'
        ]);
        exit;
    }

    // Mark OTP as used
    $stmt = $pdo->prepare("UPDATE otp_verifications SET is_used = 1 WHERE id = ?");
    $stmt->execute([$otpRecord['id']]);

    error_log("✅ OTP verified successfully for user: $email");

    echo json_encode([
        'status' => 'success',
        'message' => 'OTP verified successfully'
    ]);

} catch (PDOException $e) {
    error_log("PDO Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>