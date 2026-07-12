<?php
// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>PHPMailer Test</h2>";
echo "<p>Current directory: " . __DIR__ . "</p>";

// Check if PHPMailer exists in different locations
$paths = [
    'vendor/autoload.php',
    '../vendor/autoload.php',
    'src/PHPMailer.php',
    '../src/PHPMailer.php'
];

$found = false;
foreach ($paths as $path) {
    if (file_exists($path)) {
        echo "✅ Found: $path<br>";
        $found = true;
        require_once $path;
        break;
    } else {
        echo "❌ Not found: $path<br>";
    }
}

if (!$found) {
    echo "<br>❌ PHPMailer not found!<br>";
    echo "Please install PHPMailer:<br>";
    echo "1. Via Composer: composer require phpmailer/phpmailer<br>";
    echo "2. Or manual download: https://github.com/PHPMailer/PHPMailer<br>";
    exit;
}

// Check if PHPMailer class exists
if (class_exists('PHPMailer\PHPMailer\PHPMailer')) {
    echo "✅ PHPMailer class loaded<br>";
} else {
    echo "❌ PHPMailer class not found<br>";
    exit;
}

try {
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    
    // Server settings
    $mail->isSMTP();
    $mail->Host       = 'smtp.gmail.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'techsol983@gmail.com';  // 🔴 REPLACE WITH YOUR EMAIL
    $mail->Password   = 'ljxxyqncwuyzuytn';          // 🔴 REPLACE WITH APP PASSWORD
    $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port       = 587;
    $mail->SMTPDebug  = 2;

    // Recipients
    $mail->setFrom('makwanakevin25@gmail.com', 'Campus Vibe');
    $mail->addAddress('your-email@gmail.com', 'Test User'); // 🔴 REPLACE WITH YOUR EMAIL

    // Content
    $mail->isHTML(true);
    $mail->Subject = 'Test Email from Campus Vibe';
    $mail->Body = '<h2>✅ Email works!</h2><p>This is a test email from Campus Vibe.</p>';

    $mail->send();
    echo "✅ Email sent successfully!<br>";
    echo "Check your email inbox/spam folder.";
    
} catch (Exception $e) {
    echo "❌ Failed to send email: " . $e->getMessage() . "<br>";
    echo "Error details: " . $mail->ErrorInfo . "<br>";
}
?>