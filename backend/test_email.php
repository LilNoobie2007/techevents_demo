<?php
// backend/test_email.php - Test Email Sending

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "📧 Testing Email Sending...<br><br>";

// Check vendor folder
$vendorPath = __DIR__ . '/vendor/phpmailer/phpmailer/src/PHPMailer.php';
if (!file_exists($vendorPath)) {
    $vendorPath = __DIR__ . '/vendor/phpmailer/src/PHPMailer.php';
}
if (!file_exists($vendorPath)) {
    echo "❌ PHPMailer not found!<br>";
    echo "Please install: composer require phpmailer/phpmailer";
    exit;
}

echo "✅ PHPMailer found!<br><br>";

require_once 'config/email.php';

// CHANGE THIS TO YOUR EMAIL
$testEmail = 'ilashah.hs@gmail.com'; // Your email

echo "Sending test email to: " . $testEmail . "<br><br>";

$result = sendEmail(
    $testEmail,
    'Test Email from Campus Vibe',
    '<h1>✅ Test Email</h1>
     <p>This is a test email from Campus Vibe.</p>
     <p>If you received this, email is working!</p>
     <p>📧 Check your inbox or spam folder.</p>
     <p>🎓 Campus Vibe</p>',
    'Test Email from Campus Vibe - If you received this, email is working!'
);

echo "<hr>";

if ($result['status'] === 'success') {
    echo "✅ Email sent successfully! Check your inbox/spam.";
} else {
    echo "❌ Email failed: " . $result['message'];
}
?>