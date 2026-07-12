<?php
// backend/api/otp/test_api.php - Test API

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

echo json_encode([
    'status' => 'success',
    'message' => 'API is working!',
    'data' => [
        'time' => date('Y-m-d H:i:s')
    ]
]);
?>