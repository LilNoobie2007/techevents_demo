<?php
// backend/api/tickets/send_ticket_email.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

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

$ticket_id = isset($data['ticket_id']) ? intval($data['ticket_id']) : 0;
$email = isset($data['email']) ? trim($data['email']) : '';

if (!$ticket_id || empty($email)) {
    echo json_encode(['status' => 'error', 'message' => 'Ticket ID and Email are required']);
    exit;
}

try {
    // Get ticket details
    $stmt = $pdo->prepare("
        SELECT 
            t.*,
            e.title as event_title,
            e.event_date,
            e.event_time,
            e.venue,
            tt.name as ticket_type_name
        FROM tickets t
        LEFT JOIN events e ON t.event_id = e.id
        LEFT JOIN ticket_types tt ON t.ticket_type_id = tt.id
        WHERE t.id = ?
    ");
    $stmt->execute([$ticket_id]);
    $ticket = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$ticket) {
        throw new Exception('Ticket not found');
    }

    // Email content
    $subject = "Your Ticket for " . $ticket['event_title'];
    $message = "
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #6C5CE7; }
            .header h1 { color: #6C5CE7; margin: 0; }
            .event-details { padding: 20px 0; }
            .event-details h2 { color: #333; margin-bottom: 10px; }
            .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .detail-label { font-weight: bold; color: #666; }
            .detail-value { color: #333; }
            .ticket-code { text-align: center; font-size: 18px; font-weight: bold; color: #6C5CE7; margin: 10px 0; padding: 10px; background: #f8f9fa; border-radius: 8px; }
            .footer { text-align: center; padding-top: 20px; border-top: 1px solid #eee; color: #999; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>🎟️ Your Event Ticket</h1>
                <p>Thank you for registering!</p>
            </div>
            <div class='event-details'>
                <h2>" . htmlspecialchars($ticket['event_title']) . "</h2>
                <div class='detail-row'>
                    <span class='detail-label'>Date:</span>
                    <span class='detail-value'>" . $ticket['event_date'] . " " . $ticket['event_time'] . "</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Venue:</span>
                    <span class='detail-value'>" . htmlspecialchars($ticket['venue']) . "</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Attendee:</span>
                    <span class='detail-value'>" . htmlspecialchars($ticket['user_name']) . "</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Ticket Type:</span>
                    <span class='detail-value'>" . htmlspecialchars($ticket['ticket_type_name'] ?? 'General') . "</span>
                </div>
            </div>
            <div class='ticket-code'>
                Ticket Code: " . $ticket['ticket_code'] . "
            </div>
            <div class='footer'>
                <p>Please present this ticket at the entrance.</p>
                <p>This is a system generated email. Please do not reply.</p>
            </div>
        </div>
    </body>
    </html>
    ";

    $headers = "MIME-Version: 1.0" . "\r\n";
    $headers .= "Content-type:text/html;charset=UTF-8" . "\r\n";
    $headers .= 'From: Campus Vibe <noreply@campusvibe.com>' . "\r\n";

    $mailSent = mail($email, $subject, $message, $headers);

    if ($mailSent) {
        echo json_encode([
            'status' => 'success',
            'message' => 'Email sent successfully'
        ]);
    } else {
        echo json_encode([
            'status' => 'error',
            'message' => 'Failed to send email'
        ]);
    }

} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
} catch (PDOException $e) {
    error_log("Send Ticket Email Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>