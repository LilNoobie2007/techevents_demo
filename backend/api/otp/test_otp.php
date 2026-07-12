<?php
// backend/api/otp/test_otp.php - Test OTP API

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

echo json_encode([
    'status' => 'success',
    'message' => 'OTP API is working!',
    'data' => [
        'otp' => rand(100000, 999999),
        'time' => date('Y-m-d H:i:s')
    ]
]);
?>