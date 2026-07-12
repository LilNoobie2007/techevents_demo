<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Enable error reporting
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
    echo json_encode([
        'status' => 'error', 
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);

// If no JSON data, check POST
if (!$data) {
    $user_id = $_POST['user_id'] ?? null;
    $password = $_POST['password'] ?? null;
} else {
    $user_id = $data['user_id'] ?? null;
    $password = $data['password'] ?? null;
}

if (empty($user_id)) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'User ID is required'
    ]);
    exit;
}

try {
    // Check if user exists
    $stmt = $pdo->prepare("SELECT id, email, password FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        echo json_encode([
            'status' => 'error', 
            'message' => 'User not found'
        ]);
        exit;
    }

    // Start transaction
    $pdo->beginTransaction();

    // 1. Delete from password_change_otps (if table exists)
    try {
        $stmt = $pdo->prepare("DELETE FROM password_change_otps WHERE user_id = ?");
        $stmt->execute([$user_id]);
    } catch (PDOException $e) {
        // Table might not exist, continue
    }

    // 2. Delete from tickets (if table exists)
    try {
        $stmt = $pdo->prepare("DELETE FROM tickets WHERE user_id = ?");
        $stmt->execute([$user_id]);
    } catch (PDOException $e) {
        // Table might not exist, continue
    }

    // 3. Delete from notifications (if table exists)
    try {
        $stmt = $pdo->prepare("DELETE FROM notifications WHERE user_id = ?");
        $stmt->execute([$user_id]);
    } catch (PDOException $e) {
        // Table might not exist, continue
    }

    // 4. Delete from sessions (if table exists)
    try {
        $stmt = $pdo->prepare("DELETE FROM sessions WHERE user_id = ?");
        $stmt->execute([$user_id]);
    } catch (PDOException $e) {
        // Table might not exist, continue
    }

    // 5. Delete from email_otps (if table exists)
    try {
        $stmt = $pdo->prepare("DELETE FROM email_otps WHERE user_id = ?");
        $stmt->execute([$user_id]);
    } catch (PDOException $e) {
        // Table might not exist, continue
    }

    // 6. Finally, delete the user from users table
    $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
    $stmt->execute([$user_id]);

    // Commit transaction
    $pdo->commit();

    echo json_encode([
        'status' => 'success',
        'message' => 'Account deleted successfully'
    ]);

} catch (PDOException $e) {
    // Rollback on error
    $pdo->rollBack();
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to delete account: ' . $e->getMessage()
    ]);
}
?>