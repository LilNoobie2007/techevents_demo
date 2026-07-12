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
ini_set('display_errors', 0);

$host = 'localhost';
$dbname = 'campus_vibe';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("SET NAMES 'utf8mb4'");
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

$sub_event_id = isset($_POST['sub_event_id']) ? trim($_POST['sub_event_id']) : '';
$title = isset($_POST['title']) ? trim($_POST['title']) : '';
$description = isset($_POST['description']) ? trim($_POST['description']) : '';
$capacity = isset($_POST['capacity']) ? trim($_POST['capacity']) : '';
$duration = isset($_POST['duration']) ? trim($_POST['duration']) : '';
$start_time = isset($_POST['start_time']) ? trim($_POST['start_time']) : '';
$end_time = isset($_POST['end_time']) ? trim($_POST['end_time']) : '';
$venue = isset($_POST['venue']) ? trim($_POST['venue']) : '';
$speaker = isset($_POST['speaker']) ? trim($_POST['speaker']) : '';
$max_participants = isset($_POST['max_participants']) ? trim($_POST['max_participants']) : '';
$is_limited = isset($_POST['is_limited']) ? (int)$_POST['is_limited'] : 0;

if (empty($sub_event_id) || empty($title) || empty($capacity)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Sub-event ID, Title and Capacity are required'
    ]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        UPDATE sub_events 
        SET 
            title = ?,
            description = ?,
            capacity = ?,
            duration = ?,
            start_time = ?,
            end_time = ?,
            venue = ?,
            speaker = ?,
            max_participants = ?,
            is_limited = ?
        WHERE id = ?
    ");
    
    $stmt->execute([
        $title,
        $description,
        $capacity,
        $duration,
        $start_time,
        $end_time,
        $venue,
        $speaker,
        $max_participants,
        $is_limited,
        $sub_event_id
    ]);

    echo json_encode([
        'status' => 'success',
        'message' => 'Sub-event updated successfully'
    ]);

} catch (PDOException $e) {
    error_log("Update Sub-Event Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to update sub-event: ' . $e->getMessage()
    ]);
}
?>