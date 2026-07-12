<?php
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
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);
$google_id = $data['google_id'] ?? null;
$email = $data['email'] ?? null;
$name = $data['name'] ?? null;
$profile_picture = $data['profile_picture'] ?? null;

if (empty($google_id) || empty($email)) {
    echo json_encode(['status' => 'error', 'message' => 'Google ID and email are required']);
    exit;
}

try {
    // Check if user exists with this google_id or email
    $stmt = $pdo->prepare("SELECT id, name, email, mobile, profile_photo FROM users WHERE google_id = ? OR email = ?");
    $stmt->execute([$google_id, $email]);
    $user = $stmt->fetch();

    if ($user) {
        // ✅ User exists - update google_id if not set
        if (empty($user['google_id'])) {
            $stmt = $pdo->prepare("UPDATE users SET google_id = ?, profile_photo = ? WHERE id = ?");
            $stmt->execute([$google_id, $profile_picture, $user['id']]);
        }
        
        echo json_encode([
            'status' => 'success',
            'message' => 'Login successful',
            'user' => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'mobile' => $user['mobile'] ?? '',
                'profile_photo' => $profile_picture ?: $user['profile_photo'],
                'loginType' => 'user',
                'role' => 'user',
                'user_type' => 'user',
                'isManagement' => false
            ]
        ]);
    } else {
        // ✅ New user - create account
        $stmt = $pdo->prepare("
            INSERT INTO users (name, email, google_id, profile_photo, status, created_at) 
            VALUES (?, ?, ?, ?, 'active', NOW())
        ");
        $stmt->execute([$name, $email, $google_id, $profile_picture]);
        $user_id = $pdo->lastInsertId();

        echo json_encode([
            'status' => 'success',
            'message' => 'Account created and logged in successfully',
            'user' => [
                'id' => $user_id,
                'name' => $name,
                'email' => $email,
                'profile_photo' => $profile_picture,
                'loginType' => 'user',
                'role' => 'user',
                'user_type' => 'user',
                'isManagement' => false
            ]
        ]);
    }

} catch (PDOException $e) {
    // Log the error for debugging
    error_log('Google Login Error: ' . $e->getMessage());
    
    echo json_encode([
        'status' => 'error',
        'message' => 'Google login failed: ' . $e->getMessage()
    ]);
}
?>