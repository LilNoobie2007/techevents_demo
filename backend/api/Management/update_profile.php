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
$management_type = $_POST['management_type'] ?? null;
$organization_name = $_POST['organization_name'] ?? null;
$fest_club_name = $_POST['fest_club_name'] ?? null;

if (empty($user_id)) {
    echo json_encode(['status' => 'error', 'message' => 'User ID is required']);
    exit;
}

try {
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
    if ($management_type !== null) {
        $updateFields[] = "management_type = ?";
        $params[] = $management_type;
    }
    if ($organization_name !== null) {
        $updateFields[] = "organization_name = ?";
        $params[] = $organization_name;
    }
    if ($fest_club_name !== null) {
        $updateFields[] = "fest_club_name = ?";
        $params[] = $fest_club_name;
    }

    // Handle profile photo upload
    if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../../uploads/profile_photos/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        $fileExtension = pathinfo($_FILES['profile_photo']['name'], PATHINFO_EXTENSION);
        $fileName = 'mgmt_' . $user_id . '_' . time() . '.' . $fileExtension;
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

    $params[] = $user_id;
    $query = "UPDATE management SET " . implode(", ", $updateFields) . " WHERE id = ?";
    $stmt = $pdo->prepare($query);
    $stmt->execute($params);

    // Get updated user data
    $stmt = $pdo->prepare("
        SELECT id, name, email, mobile, management_type, organization_name, 
               fest_club_name, profile_photo, id_card_path, org_code, 
               is_mobile_verified, status 
        FROM management 
        WHERE id = ?
    ");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    echo json_encode([
        'status' => 'success',
        'message' => 'Profile updated successfully',
        'user' => $user
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Update failed: ' . $e->getMessage()
    ]);
}
?>