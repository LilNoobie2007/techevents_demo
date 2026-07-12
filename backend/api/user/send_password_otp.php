<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Enable error reporting
error_reporting(E_ALL);
ini_set('display_errors', 1);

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
    echo json_encode([
        'status' => 'error', 
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);
$email = $data['email'] ?? null;
$user_id = $data['user_id'] ?? null;

if (empty($email) || empty($user_id)) {
    echo json_encode([
        'status' => 'error', 
        'message' => 'Email and User ID are required'
    ]);
    exit;
}

// Generate 6-digit OTP
$otp = sprintf("%06d", rand(100000, 999999));
$expires_at = date('Y-m-d H:i:s', strtotime('+5 minutes'));

try {
    // Check if user exists
    $stmt = $pdo->prepare("SELECT id, email, name FROM users WHERE id = ? AND email = ?");
    $stmt->execute([$user_id, $email]);
    $user = $stmt->fetch();

    if (!$user) {
        echo json_encode([
            'status' => 'error', 
            'message' => 'User not found'
        ]);
        exit;
    }

    // Delete old OTP
    $stmt = $pdo->prepare("DELETE FROM password_change_otps WHERE user_id = ?");
    $stmt->execute([$user_id]);

    // Insert new OTP
    $stmt = $pdo->prepare("INSERT INTO password_change_otps (user_id, email, otp, expires_at, created_at) VALUES (?, ?, ?, ?, NOW())");
    $stmt->execute([$user_id, $email, $otp, $expires_at]);

    // ============================================
    // LOAD PHPMailer
    // ============================================
    $phpmailerLoaded = false;
    
    // Try Composer autoload
    if (file_exists('../../vendor/autoload.php')) {
        require_once '../../vendor/autoload.php';
        $phpmailerLoaded = true;
    } 
    // Try manual src folder
    else if (file_exists('../../src/PHPMailer.php')) {
        require_once '../../src/PHPMailer.php';
        require_once '../../src/SMTP.php';
        require_once '../../src/Exception.php';
        $phpmailerLoaded = true;
    }
    // Try one level up
    else if (file_exists('../vendor/autoload.php')) {
        require_once '../vendor/autoload.php';
        $phpmailerLoaded = true;
    }
    
    if (!$phpmailerLoaded) {
        echo json_encode([
            'status' => 'error',
            'message' => 'PHPMailer not found. Please install PHPMailer.',
            'debug' => 'Run: composer require phpmailer/phpmailer'
        ]);
        exit;
    }

    try {
        // ============================================
        // SEND EMAIL USING PHPMailer
        // ============================================
        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        
        // Server settings
        $mail->isSMTP();
        $mail->Host       = 'smtp.gmail.com';
        $mail->SMTPAuth   = true;
        $mail->Username   = 'techsol983@gmail.com';  // 🔴 REPLACE WITH YOUR GMAIL
        $mail->Password   = 'ljxxyqncwuyzuytn';          // 🔴 REPLACE WITH APP PASSWORD
        $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;

        // Recipients
        $mail->setFrom('techsol983@gmail.com', 'Campus Vibe');
        $mail->addAddress($email, $user['name'] ?? 'User');

        // Content
        $mail->isHTML(true);
        $mail->Subject = '🔐 Password Change OTP - Campus Vibe';
        $mail->Body = '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; background: #f6f6f6; margin: 0; padding: 0; }
                .container { max-width: 500px; margin: 40px auto; background: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); }
                .header { text-align: center; margin-bottom: 30px; }
                .logo { font-size: 48px; margin-bottom: 10px; }
                .title { font-size: 24px; font-weight: 700; color: #1A1A2E; margin: 0; }
                .subtitle { font-size: 14px; color: #8A8AA8; margin: 5px 0 0 0; }
                .otp-box { background: linear-gradient(135deg, #6C5CE7, #A29BFE); border-radius: 16px; padding: 30px; text-align: center; margin: 25px 0; box-shadow: 0 8px 30px rgba(108, 92, 231, 0.3); }
                .otp-code { font-size: 48px; font-weight: 900; color: #ffffff; letter-spacing: 12px; text-shadow: 0 2px 10px rgba(0,0,0,0.2); }
                .otp-label { font-size: 12px; color: rgba(255,255,255,0.8); margin-bottom: 10px; }
                .otp-valid { font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 10px; }
                .message { color: #555; font-size: 15px; line-height: 1.6; margin: 20px 0; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e8e8e8; font-size: 12px; color: #999; }
                .warning { background: #FFF3CD; border: 1px solid #FFEAA7; border-radius: 8px; padding: 12px; margin: 15px 0; color: #856404; font-size: 13px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <div class="logo">🔐</div>
                    <h1 class="title">Campus Vibe</h1>
                    <p class="subtitle">Password Change Request</p>
                </div>
                
                <p class="message">Hello ' . ($user['name'] ?? 'User') . ',</p>
                <p class="message">You requested to change your password. Please use the OTP below to verify your identity.</p>
                
                <div class="otp-box">
                    <div class="otp-label">📧 YOUR PASSWORD CHANGE OTP</div>
                    <div class="otp-code">' . $otp . '</div>
                    <div class="otp-valid">⏱️ Valid for 5 minutes</div>
                </div>
                
                <div class="warning">
                    ⚠️ If you didn\'t request this, please ignore this email and contact support immediately.
                </div>
                
                <p class="message">For security, never share this OTP with anyone.</p>
                
                <div class="footer">
                    <p>&copy; 2026 Campus Vibe. All rights reserved.</p>
                    <p><a href="mailto:support@campusvibe.com" style="color:#6C5CE7;text-decoration:none;">support@campusvibe.com</a></p>
                </div>
            </div>
        </body>
        </html>
        ';

        $mail->AltBody = "Your OTP for password change is: " . $otp . "\n\nValid for 5 minutes.\n\nIf you didn't request this, please ignore this email.";

        $mail->send();
        
        echo json_encode([
            'status' => 'success',
            'message' => 'OTP sent to your registered email! Please check your inbox/spam.'
        ]);

    } catch (Exception $e) {
        // Log the error
        error_log("PHPMailer Error: " . $e->getMessage());
        error_log("PHPMailer Error Info: " . $mail->ErrorInfo);
        
        // Return error with OTP for testing
        echo json_encode([
            'status' => 'error',
            'message' => 'Failed to send email: ' . $e->getMessage(),
            'debug_otp' => $otp,
            'debug' => [
                'error' => $e->getMessage(),
                'mailer_error' => $mail->ErrorInfo ?? 'No error info'
            ]
        ]);
    }

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>