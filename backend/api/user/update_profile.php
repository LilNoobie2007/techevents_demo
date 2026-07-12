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
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

// Get POST data
$user_id = $_POST['user_id'] ?? null;
$name = $_POST['name'] ?? null;
$email = $_POST['email'] ?? null;
$mobile = $_POST['mobile'] ?? null;
$college = $_POST['college'] ?? null;
$department = $_POST['department'] ?? null;

// Validate
if (empty($user_id)) {
    echo json_encode(['status' => 'error', 'message' => 'User ID is required']);
    exit;
}

try {
    // Start building the update query
    $updateFields = [];
    $params = [];

    if ($name !== null) {
        $updateFields[] = "name = ?";
        $params[] = $name;
    }
    if ($email !== null) {
        $updateFields[] = "email = ?";
        $params[] = $email;
    }
    if ($mobile !== null) {
        $updateFields[] = "mobile = ?";
        $params[] = $mobile;
    }
    if ($college !== null) {
        $updateFields[] = "college = ?";
        $params[] = $college;
    }
    if ($department !== null) {
        $updateFields[] = "department = ?";
        $params[] = $department;
    }

    // Handle profile photo upload
    if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../../uploads/profile_photos/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        $fileExtension = pathinfo($_FILES['profile_photo']['name'], PATHINFO_EXTENSION);
        $fileName = 'profile_' . $user_id . '_' . time() . '.' . $fileExtension;
        $targetFile = $uploadDir . $fileName;
        
        if (move_uploaded_file($_FILES['profile_photo']['tmp_name'], $targetFile)) {
            $updateFields[] = "profile_photo = ?";
            $params[] = $fileName;
        }
    }

    if (empty($updateFields)) {
        echo json_encode(['status' => 'error', 'message' => 'No fields to update']);
        exit;
    }

    // Add user_id to params for WHERE clause
    $params[] = $user_id;

    $query = "UPDATE users SET " . implode(", ", $updateFields) . " WHERE id = ?";
    $stmt = $pdo->prepare($query);
    $stmt->execute($params);

    // ✅ Get updated user data - removed user_type
    $stmt = $pdo->prepare("SELECT id, name, email, mobile, college, department, profile_photo FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    echo json_encode([
        'status' => 'success',
        'message' => 'Profile updated successfully',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'] ?? '',
            'email' => $user['email'] ?? '',
            'mobile' => $user['mobile'] ?? '',
            'college' => $user['college'] ?? '',
            'department' => $user['department'] ?? '',
            'profile_photo' => $user['profile_photo'] ?? null
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Update failed: ' . $e->getMessage()
    ]);
}
?>