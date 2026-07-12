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
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed']);
    exit;
}

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);
$name = $data['name'] ?? null;
$email = $data['email'] ?? null;
$mobile = $data['mobile'] ?? null;
$password = $data['password'] ?? null;
$management_type = $data['management_type'] ?? null;
$organization_name = $data['organization_name'] ?? null;
$fest_club_name = $data['fest_club_name'] ?? null;

if (empty($name) || empty($email) || empty($password)) {
    echo json_encode(['status' => 'error', 'message' => 'Name, email, and password are required']);
    exit;
}

// Check if email already exists
$stmt = $pdo->prepare("SELECT id FROM management WHERE email = ?");
$stmt->execute([$email]);
if ($stmt->rowCount() > 0) {
    echo json_encode(['status' => 'error', 'message' => 'Email already registered']);
    exit;
}

// Generate unique org code
function generateOrgCode() {
    $letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $code = '';
    for ($i = 0; $i < 2; $i++) {
        $code .= $letters[rand(0, 25)];
    }
    for ($i = 0; $i < 4; $i++) {
        $code .= rand(0, 9);
    }
    return $code;
}

$isUnique = false;
$attempts = 0;
$org_code = '';

while (!$isUnique && $attempts < 10) {
    $org_code = generateOrgCode();
    $stmt = $pdo->prepare("SELECT id FROM management WHERE org_code = ?");
    $stmt->execute([$org_code]);
    if ($stmt->rowCount() === 0) {
        $isUnique = true;
    }
    $attempts++;
}

if (!$isUnique) {
    echo json_encode(['status' => 'error', 'message' => 'Failed to generate unique organization code']);
    exit;
}

// Hash password
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

try {
    $stmt = $pdo->prepare("
        INSERT INTO management (name, email, mobile, password, management_type, 
                                organization_name, fest_club_name, org_code, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
    ");
    $stmt->execute([$name, $email, $mobile, $hashedPassword, $management_type, 
                    $organization_name, $fest_club_name, $org_code]);

    $management_id = $pdo->lastInsertId();

    echo json_encode([
        'status' => 'success',
        'message' => 'Management account created successfully',
        'management_id' => $management_id,
        'org_code' => $org_code
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Registration failed: ' . $e->getMessage()
    ]);
}
?>