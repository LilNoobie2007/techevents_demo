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

$event_id = isset($_POST['event_id']) ? trim($_POST['event_id']) : '';
$user_id = isset($_POST['user_id']) ? trim($_POST['user_id']) : '';
$user_type = isset($_POST['user_type']) ? trim($_POST['user_type']) : 'management';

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

error_log("Update Event - Event ID: $event_id, User ID: $user_id, User Type: $user_type");

if (empty($event_id) || empty($user_id) || empty($title) || empty($event_date) || empty($capacity)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Event ID, User ID, Title, Date and Capacity are required'
    ]);
    exit;
}

try {
    // Get event details
    $stmt = $pdo->prepare("SELECT created_by, created_by_type, org_code FROM events WHERE id = ?");
    $stmt->execute([$event_id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$event) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Event not found'
        ]);
        exit;
    }

    $canEdit = false;

    // ✅ Case 1: User is the creator of the event
    if ($event['created_by'] == $user_id && $event['created_by_type'] === $user_type) {
        $canEdit = true;
        error_log("✅ User is the creator of this event");
    }

    // ✅ Case 2: User is a management user and the event belongs to their organization
    if ($user_type === 'management') {
        $stmt = $pdo->prepare("SELECT org_code FROM management WHERE id = ?");
        $stmt->execute([$user_id]);
        $management = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($management && $management['org_code'] === $event['org_code']) {
            $canEdit = true;
            error_log("✅ Management user can edit event in their organization");
        }
    }

    // ✅ Case 3: User is a sub admin and the event belongs to their organization
    if ($user_type === 'sub_admin') {
        $stmt = $pdo->prepare("SELECT org_code FROM sub_admins WHERE id = ?");
        $stmt->execute([$user_id]);
        $subAdmin = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($subAdmin && $subAdmin['org_code'] === $event['org_code']) {
            $canEdit = true;
            error_log("✅ Sub Admin user can edit event in their organization");
        }
    }

    if (!$canEdit) {
        error_log("❌ User does not have permission to edit this event");
        echo json_encode([
            'status' => 'error',
            'message' => 'You do not have permission to edit this event'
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

    // Update event
    $sql = "
        UPDATE events 
        SET 
            title = ?,
            description = ?,
            category = ?,
            event_date = ?,
            event_time = ?,
            venue = ?,
            venue_map_link = ?,
            capacity = ?,
            additional_details = ?,
            status = ?
    ";
    
    $params = [
        $title,
        $description,
        $category,
        $event_date,
        $event_time,
        $venue,
        $venue_map_link,
        $capacity,
        $additional_details,
        $status
    ];

    if ($image_url) {
        $sql .= ", image_url = ?";
        $params[] = $image_url;
    }

    $sql .= " WHERE id = ?";
    $params[] = $event_id;

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    error_log("✅ Event updated successfully: ID $event_id");

    echo json_encode([
        'status' => 'success',
        'message' => 'Event updated successfully'
    ]);

} catch (PDOException $e) {
    error_log("Update Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to update event: ' . $e->getMessage()
    ]);
}
?>