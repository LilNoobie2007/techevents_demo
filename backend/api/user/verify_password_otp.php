<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Database connection
$host = 'localhost';
$dbname = 'campus_vibe';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$user_id = $data['user_id'] ?? null;
$otp = $data['otp'] ?? null;
$new_password = $data['new_password'] ?? null;

if (empty($user_id) || empty($otp) || empty($new_password)) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'User ID, OTP, and new password are required'
    ]);
    exit;
}

if (strlen($new_password) < 6) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'Password must be at least 6 characters'
    ]);
    exit;
}

try {
    // Get OTP from database
    $stmt = $pdo->prepare("SELECT otp, expires_at FROM password_change_otps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1");
    $stmt->execute([$user_id]);
    $record = $stmt->fetch();

    if (!$record) {
        echo json_encode([
            'status' => 'error', 
            'message' => 'OTP not found. Please request a new OTP.'
        ]);
        exit;
    }

    // Check if OTP is expired
    $now = new DateTime();
    $expiresAt = new DateTime($record['expires_at']);
    
    if ($now > $expiresAt) {
        $stmt = $pdo->prepare("DELETE FROM password_change_otps WHERE user_id = ?");
        $stmt->execute([$user_id]);
        echo json_encode([
            'status' => 'error', 
            'message' => 'OTP has expired. Please request a new OTP.'
        ]);
        exit;
    }

    // Verify OTP
    if ($record['otp'] !== $otp) {
        echo json_encode([
            'status' => 'error', 
            'message' => 'Invalid OTP. Please try again.'
        ]);
        exit;
    }

    // ✅ OTP verified - Update password
    $hashedPassword = password_hash($new_password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
    $stmt->execute([$hashedPassword, $user_id]);

    // Delete used OTP
    $stmt = $pdo->prepare("DELETE FROM password_change_otps WHERE user_id = ?");
    $stmt->execute([$user_id]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Password changed successfully! ✅'
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>