<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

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
        'message' => 'Database connection failed'
    ]);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$user_id = $data['user_id'] ?? null;
$current_password = $data['current_password'] ?? null;

if (empty($user_id) || empty($current_password)) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'User ID and password are required'
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        echo json_encode([
            'status' => 'error', 
            'message' => 'User not found'
        ]);
        exit;
    }

    if (password_verify($current_password, $user['password'])) {
        echo json_encode([
            'status' => 'success', 
            'message' => 'Password verified ✅'
        ]);
    } else {
        echo json_encode([
            'status' => 'error', 
            'message' => 'Current password is incorrect ❌'
        ]);
    }
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'Verification failed'
    ]);
}
?>