<?php
// backend/config/email.php - Email Configuration

$vendorDir = __DIR__ . '/../vendor/phpmailer/phpmailer/src/';

if (!file_exists($vendorDir . 'PHPMailer.php')) {
    $vendorDir = __DIR__ . '/../vendor/phpmailer/src/';
}

require_once $vendorDir . 'Exception.php';
require_once $vendorDir . 'PHPMailer.php';
require_once $vendorDir . 'SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

function sendEmail($to, $subject, $body, $altBody = '') {
    $mail = new PHPMailer(true);
    
    try {
        // SMTP Debug = 0 (no output)
        $mail->SMTPDebug = 0;  // ← SET TO 0 FOR NO DEBUG OUTPUT
        $mail->Debugoutput = 'html';
        
        $mail->isSMTP();                           
        $mail->Host       = 'smtp.gmail.com';      
        $mail->SMTPAuth   = true;                  
        $mail->Username   = 'techsol983@gmail.com';
        $mail->Password   = 'ljxxyqncwuyzuytn';    // ← REPLACE WITH YOUR APP PASSWORD
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;                   

        $mail->setFrom('makwanakevin25@gmail.com', 'Campus Vibe');
        $mail->addAddress($to);                    
        $mail->addReplyTo('makwanakevin25@gmail.com', 'Campus Vibe');

        $mail->isHTML(true);                       
        $mail->Subject = $subject;
        $mail->Body    = $body;
        $mail->AltBody = $altBody;

        $mail->send();
        return ['status' => 'success', 'message' => 'Email sent successfully'];
    } catch (Exception $e) {
        return ['status' => 'error', 'message' => $mail->ErrorInfo];
    }
}
?>