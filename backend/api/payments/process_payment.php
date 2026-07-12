// backend/api/payments/process_payment.php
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

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

$booking_id = $data['booking_id'] ?? '';
$payment_method = $data['payment_method'] ?? 'upi';
$payment_details = $data['payment_details'] ?? [];

if (empty($booking_id)) {
    echo json_encode(['status' => 'error', 'message' => 'Booking ID is required']);
    exit;
}

try {
    // Get booking
    $stmt = $pdo->prepare("SELECT * FROM bookings WHERE id = ?");
    $stmt->execute([$booking_id]);
    $booking = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$booking) {
        echo json_encode(['status' => 'error', 'message' => 'Booking not found']);
        exit;
    }

    // For demo purposes, we'll simulate successful payment
    // In production, integrate with Razorpay, Stripe, etc.
    $transaction_id = 'TXN_' . strtoupper(uniqid());
    $payment_status = 'completed';

    // Update payment
    $stmt = $pdo->prepare("
        UPDATE payments 
        SET payment_method = ?, transaction_id = ?, payment_status = ?, 
            gateway_response = ?, payment_date = NOW()
        WHERE booking_id = ?
    ");
    $stmt->execute([
        $payment_method,
        $transaction_id,
        $payment_status,
        json_encode(['status' => 'success', 'transaction_id' => $transaction_id]),
        $booking_id
    ]);

    // Update booking status
    $stmt = $pdo->prepare("UPDATE bookings SET payment_status = 'completed', status = 'confirmed' WHERE id = ?");
    $stmt->execute([$booking_id]);

    // Generate QR code
    $qr_data = "TICKET-ID: " . $booking['id'] . " | GUEST: " . $booking['name'] . " | EVENT-ID: " . $booking['event_id'];
    $qr_image = generateQRCode($qr_data);

    // Update booking with QR code
    $stmt = $pdo->prepare("UPDATE bookings SET qr_code_data = ?, qr_code_image = ? WHERE id = ?");
    $stmt->execute([$qr_data, $qr_image, $booking_id]);

    // If it's a multi-day event, create passes
    $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
    $stmt->execute([$booking['event_id']]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($event['is_multi_day'] ?? false) {
        $days = json_decode($event['event_days'] ?? '[]', true);
        foreach ($days as $day) {
            $pass_data = "PASS: " . $booking['id'] . " | DAY: " . $day['date'] . " | GUEST: " . $booking['name'];
            $stmt = $pdo->prepare("
                INSERT INTO ticket_passes (booking_id, pass_type, pass_date, pass_time, qr_code_data)
                VALUES (?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $booking_id,
                $booking['ticket_type'] ?? 'daily',
                $day['date'],
                $day['time'] ?? '00:00:00',
                $pass_data
            ]);
        }
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Payment successful!',
        'booking_id' => $booking_id,
        'transaction_id' => $transaction_id,
        'qr_code' => $qr_image,
        'ticket_details' => [
            'event_title' => $event['title'],
            'name' => $booking['name'],
            'ticket_id' => $booking['id']
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}

function generateQRCode($data) {
    // Use Google Charts API for demo
    // In production, use a library like phpqrcode
    return "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" . urlencode($data);
}
?>
