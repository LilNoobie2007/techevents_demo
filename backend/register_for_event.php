<?php
// 1. Core API Security Headers
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

ini_set('display_errors', 0);
ob_start();

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require 'vendor/autoload.php'; 
require_once 'db.php';         

$input_data = json_decode(file_get_contents("php://input"), true);

$event_id = isset($input_data['event_id']) ? intval($input_data['event_id']) : null;
$name = isset($input_data['name']) ? trim($input_data['name']) : null;
$email = isset($input_data['email']) ? trim($input_data['email']) : null;

if (!$event_id || !$name || !$email) {
    ob_clean();
    echo json_encode(["status" => "error", "message" => "Malformed Payload: Required fields missing."]);
    exit();
}

try {
    // 2. CRITICAL PRE-CHECK: Validate Duplicate Logic Before Committing Any Rows
    $check_stmt = $conn->prepare("SELECT id FROM attendees WHERE event_id = ? AND email = ?");
    $check_stmt->bind_param("is", $event_id, $email);
    $check_stmt->execute();
    $check_result = $check_stmt->get_result();
    
    if ($check_result->num_rows > 0) {
        $check_stmt->close();
        ob_clean();
        echo json_encode(["status" => "error", "message" => "You have already registered a pass for this gathering."]);
        exit();
    }
    $check_stmt->close();

    // 3. Fetch Event Context Metadata
    $event_stmt = $conn->prepare("SELECT title, venue, event_date, event_time FROM events WHERE id = ?");
    $event_stmt->bind_param("i", $event_id);
    $event_stmt->execute();
    $event_data = $event_stmt->get_result()->fetch_assoc();
    $event_stmt->close();

    if (!$event_data) {
        ob_clean();
        echo json_encode(["status" => "error", "message" => "Target event configuration not found."]);
        exit();
    }

    $event_title = $event_data['title'];
    $event_venue = $event_data['venue'] ?? 'TBD';
    $event_date  = $event_data['event_date'];
    $event_time  = $event_data['event_time'] ?? 'TBD';

    // 4. PRE-CALCULATE AUTO_INCREMENT REFERENCE ID
    // We fetch the next ID to securely embed it into the QR code string before pushing the record
    $result = $conn->query("SHOW TABLE STATUS LIKE 'attendees'");
    $row = $result->fetch_assoc();
    $predicted_ticket_id = $row['Auto_increment'] ?? rand(1000, 9999);

    // 5. Build the Scannable QR Vector String
    $qr_raw_string = "TICKET-ID: {$predicted_ticket_id} | GUEST: {$name} | EVENT-ID: {$event_id}";
    $qr_api_url = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=" . urlencode($qr_raw_string);

    // 6. INITIALIZE PHPMailer SMTP TRANSACTION FIRST
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host       = 'smtp.gmail.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'techsol983@gmail.com'; 
    $mail->Password   = 'ljxx yqnc wuyz uytn'; // ⚠️ Type your 16-character App Password here
    $mail->SMTPSecure = 'tls'; 
    $mail->Port       = 587; 

    $mail->setFrom('techsol983@gmail.com', 'Tech Events Hub');
    $mail->addAddress($email, $name);

    $mail->isHTML(true);
    $mail->Subject = "Your Digital Pass: " . $event_title;
    $mail->Body = "
        <div style='font-family: Arial, sans-serif; background-color: #F2F2E9; padding: 30px; color: #4A4A4A; max-width: 500px; margin: 0 auto; border: 1px solid #CBCBCB; border-radius: 8px;'>
            <h2 style='color: #6D8196; border-bottom: 2px solid #CBCBCB; padding-bottom: 10px; margin-top: 0;'>Booking Confirmed! 🎉</h2>
            <p>Hello <strong>{$name}</strong>,</p>
            <p>Your entry clearance pass for <strong>{$event_title}</strong> has been cataloged successfully.</p>
            
            <div style='background-color: #F8F8F2; padding: 15px; border-left: 4px solid #6D8196; margin: 20px 0;'>
                <p style='margin: 5px 0;'>📍 <strong>Venue:</strong> {$event_venue}</p>
                <p style='margin: 5px 0;'>🗓️ <strong>Date:</strong> {$event_date}</p>
                <p style='margin: 5px 0;'>⏰ <strong>Time:</strong> {$event_time}</p>
                <p style='margin: 5px 0; color: #6D8196;'>🎫 <strong>Ticket Reference:</strong> #{$predicted_ticket_id}</p>
            </div>
            
            <p style='text-align: center; margin: 25px 0 10px 0; font-weight: bold;'>Present this QR code for scanner verification at the entry point:</p>
            <div style='text-align: center; margin-bottom: 25px;'>
                <img src='{$qr_api_url}' alt='Ticket QR' style='border: 1px solid #CBCBCB; padding: 10px; background: white; border-radius: 4px;' />
            </div>
            <p style='font-size: 12px; color: #6D8196; text-align: center; border-top: 1px solid #CBCBCB; padding-top: 15px; margin-bottom: 0;'>
                Engineered with React & PHP • Tech Events Team
            </p>
        </div>
    ";

    // 🚀 Fire SMTP Transmission first. If it crashes, it drops straight to catch() WITHOUT adding corrupt data to MySQL
    $mail->send(); 

    // 7. DB REGISTRATION PHASE: Executes only if the email dispatch returns 100% success
    $stmt = $conn->prepare("INSERT INTO attendees (event_id, name, email, is_scanned) VALUES (?, ?, ?, 0)");
    $stmt->bind_param("iss", $event_id, $name, $email);
    $stmt->execute();
    $actual_ticket_id = $stmt->insert_id; 
    $stmt->close();

    // Seat metrics incrementor loop
    $update_stmt = $conn->prepare("UPDATE events SET booked_seats = booked_seats + 1 WHERE id = ?");
    $update_stmt->bind_param("i", $event_id);
    $update_stmt->execute();
    $update_stmt->close();

    ob_clean();
    echo json_encode([
        "status" => "success",
        "message" => "Registration successful! Pass generated and emailed.",
        "ticket_id" => $actual_ticket_id
    ]);
    exit();

} catch (Exception $e) {
    ob_clean();
    echo json_encode([
        "status" => "error",
        "message" => "Mailing service error: Unable to complete your pass dispatch. Please verify your SMTP settings.",
        "debug_phpmailer" => $mail->ErrorInfo
    ]);
    exit();
}
?>