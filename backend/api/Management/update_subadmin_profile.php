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
$subadmin_id = $_POST['subadmin_id'] ?? '';
$name = $_POST['name'] ?? '';
$email = $_POST['email'] ?? '';

if (empty($subadmin_id)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Subadmin ID is required'
    ]);
    exit;
}

try {
    // Check if sub admin exists
    $stmt = $pdo->prepare("SELECT * FROM sub_admins WHERE id = ?");
    $stmt->execute([$subadmin_id]);
    $subadmin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$subadmin) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Sub admin not found'
        ]);
        exit;
    }

    // Handle profile photo upload (optional - subadmin may not have profile photo)
    $profile_photo = $subadmin['profile_photo'] ?? null;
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
                if ($profile_photo && file_exists('../../' . $profile_photo)) {
                    unlink('../../' . $profile_photo);
                }
                $profile_photo = 'uploads/profiles/' . $filename;
            }
        }
    }

    // Update sub admin profile
    $stmt = $pdo->prepare("
        UPDATE sub_admins 
        SET 
            name = ?,
            email = ?,
            profile_photo = ?,
            updated_at = NOW()
        WHERE id = ?
    ");
    
    $stmt->execute([
        $name,
        $email,
        $profile_photo,
        $subadmin_id
    ]);

    // Get updated profile with management info
    $stmt = $pdo->prepare("
        SELECT 
            s.id as subadmin_id,
            s.name,
            s.email,
            s.sub_admin_role as role,
            s.org_code,
            s.id_card_path,
            s.profile_photo,
            s.status,
            s.created_at,
            s.updated_at,
            s.last_login,
            m.organization_name,
            m.management_type,
            m.fest_club_name
        FROM sub_admins s
        LEFT JOIN management m ON s.org_code = m.org_code
        WHERE s.id = ?
    ");
    $stmt->execute([$subadmin_id]);
    $updatedProfile = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'message' => 'Profile updated successfully',
        'profile' => $updatedProfile
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>