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
$title = isset($_POST['title']) ? trim($_POST['title']) : '';
$description = isset($_POST['description']) ? trim($_POST['description']) : '';
$category = isset($_POST['category']) ? trim($_POST['category']) : 'conference';
$event_date = isset($_POST['event_date']) ? trim($_POST['event_date']) : '';
$event_time = isset($_POST['event_time']) ? trim($_POST['event_time']) : '';
$venue = isset($_POST['venue']) ? trim($_POST['venue']) : '';
$venue_map_link = isset($_POST['venue_map_link']) ? trim($_POST['venue_map_link']) : '';
$capacity = isset($_POST['capacity']) ? trim($_POST['capacity']) : '';
$additional_details = isset($_POST['additional_details']) ? trim($_POST['additional_details']) : '';
$status = isset($_POST['status']) ? trim($_POST['status']) : 'published';

// User info
$user_id = isset($_POST['user_id']) ? trim($_POST['user_id']) : '';
$user_type = isset($_POST['user_type']) ? trim($_POST['user_type']) : 'management';
$org_code = isset($_POST['org_code']) ? trim($_POST['org_code']) : '';

error_log("Create Event - User: $user_id, Type: $user_type, Org: $org_code");

if (empty($user_id) || empty($title) || empty($event_date) || empty($capacity)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'User ID, Title, Date and Capacity are required'
    ]);
    exit;
}

try {
    // If org_code is not provided, get it from user's record
    if (empty($org_code)) {
        if ($user_type === 'management') {
            $stmt = $pdo->prepare("SELECT org_code FROM management WHERE id = ?");
            $stmt->execute([$user_id]);
            $userData = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($userData) {
                $org_code = $userData['org_code'];
            }
        } else if ($user_type === 'sub_admin') {
            $stmt = $pdo->prepare("SELECT org_code FROM sub_admins WHERE id = ?");
            $stmt->execute([$user_id]);
            $userData = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($userData) {
                $org_code = $userData['org_code'];
            }
        }
    }

    if (empty($org_code)) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Organization code not found'
        ]);
        exit;
    }

    // Handle image upload
    $image_url = null;
    if (isset($_FILES['image_file']) && $_FILES['image_file']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../../uploads/events/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        $extension = strtolower(pathinfo($_FILES['image_file']['name'], PATHINFO_EXTENSION));
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        
        if (in_array($extension, $allowedExtensions)) {
            $filename = uniqid() . '.' . $extension;
            $targetPath = $uploadDir . $filename;
            if (move_uploaded_file($_FILES['image_file']['tmp_name'], $targetPath)) {
                $image_url = 'uploads/events/' . $filename;
            }
        }
    }

    // ✅ FIX: Insert event with correct created_by_type
    $stmt = $pdo->prepare("
        INSERT INTO events (
            title, description, category, event_date, event_time, 
            venue, venue_map_link, capacity, additional_details, 
            org_code, created_by, created_by_type, status, image_url
        ) VALUES (
            ?, ?, ?, ?, ?, 
            ?, ?, ?, ?, 
            ?, ?, ?, ?, ?
        )
    ");
    
    $stmt->execute([
        $title,
        $description,
        $category,
        $event_date,
        $event_time,
        $venue,
        $venue_map_link,
        $capacity,
        $additional_details,
        $org_code,
        $user_id,
        $user_type,  // ✅ This is the fix - use the actual user_type from request
        $status,
        $image_url
    ]);

    $event_id = $pdo->lastInsertId();

    // Get created_by name
    $created_by_name = '';
    $created_by_display = '';
    if ($user_type === 'management') {
        $stmt = $pdo->prepare("SELECT name FROM management WHERE id = ?");
        $stmt->execute([$user_id]);
        $creator = $stmt->fetch(PDO::FETCH_ASSOC);
        $created_by_name = $creator['name'] ?? 'Management';
        $created_by_display = '🏛️ Management';
    } else {
        $stmt = $pdo->prepare("SELECT name FROM sub_admins WHERE id = ?");
        $stmt->execute([$user_id]);
        $creator = $stmt->fetch(PDO::FETCH_ASSOC);
        $created_by_name = $creator['name'] ?? 'Sub Admin';
        $created_by_display = '🛡️ Sub Admin';
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Event created successfully',
        'event_id' => $event_id,
        'created_by' => $created_by_name,
        'created_by_type' => $user_type,
        'created_by_display' => $created_by_display
    ]);

} catch (PDOException $e) {
    error_log("Create Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to create event: ' . $e->getMessage()
    ]);
}
?>