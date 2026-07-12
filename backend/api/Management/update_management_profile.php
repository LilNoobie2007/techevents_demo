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

// Get POST data (multipart/form-data)
$user_id = $_POST['user_id'] ?? '';
$name = $_POST['name'] ?? '';
$email = $_POST['email'] ?? '';
$mobile = $_POST['mobile'] ?? '';
$management_type = $_POST['management_type'] ?? '';
$organization_name = $_POST['organization_name'] ?? '';
$fest_club_name = $_POST['fest_club_name'] ?? '';
$about = $_POST['about'] ?? '';
$website = $_POST['website'] ?? '';
$address = $_POST['address'] ?? '';

if (empty($user_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'User ID is required'
    ]);
    exit;
}

try {
    // Check if user exists
    $stmt = $pdo->prepare("SELECT * FROM management WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Management user not found'
        ]);
        exit;
    }

    // Handle profile photo upload
    $profile_photo = $user['profile_photo'];
    if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../../uploads/profiles/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        $extension = strtolower(pathinfo($_FILES['profile_photo']['name'], PATHINFO_EXTENSION));
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
        
        if (in_array($extension, $allowedExtensions)) {
            $filename = uniqid() . '.' . $extension;
            $targetPath = $uploadDir . $filename;
            if (move_uploaded_file($_FILES['profile_photo']['tmp_name'], $targetPath)) {
                // Delete old photo if exists
                if ($profile_photo && file_exists('../../' . $profile_photo)) {
                    unlink('../../' . $profile_photo);
                }
                $profile_photo = 'uploads/profiles/' . $filename;
            }
        }
    }

    // Update management profile
    $stmt = $pdo->prepare("
        UPDATE management 
        SET 
            name = ?,
            email = ?,
            mobile = ?,
            management_type = ?,
            organization_name = ?,
            fest_club_name = ?,
            about = ?,
            website = ?,
            address = ?,
            profile_photo = ?,
            updated_at = NOW()
        WHERE id = ?
    ");
    
    $stmt->execute([
        $name,
        $email,
        $mobile,
        $management_type,
        $organization_name,
        $fest_club_name,
        $about,
        $website,
        $address,
        $profile_photo,
        $user_id
    ]);

    // Get updated user data
    $stmt = $pdo->prepare("SELECT * FROM management WHERE id = ?");
    $stmt->execute([$user_id]);
    $updatedUser = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'message' => 'Profile updated successfully',
        'user' => $updatedUser
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>