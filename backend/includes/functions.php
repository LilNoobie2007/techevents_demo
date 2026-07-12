<?php
// backend/includes/functions.php - Helper Functions

function sendResponse($status, $message, $data = []) {
    $response = ['status' => $status, 'message' => $message];
    if (!empty($data)) {
        $response = array_merge($response, $data);
    }
    echo json_encode($response);
    exit;
}

function uploadFile($file, $targetDir, $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif']) {
    // Create directory if not exists
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0777, true);
    }

    $fileName = basename($file['name']);
    $fileExt = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
    $fileSize = $file['size'];
    $fileTmp = $file['tmp_name'];

    // Validate file type
    if (!in_array($fileExt, $allowedExtensions)) {
        return ['status' => 'error', 'message' => 'Invalid file type. Allowed: ' . implode(', ', $allowedExtensions)];
    }

    // Validate file size (5MB max)
    if ($fileSize > 5 * 1024 * 1024) {
        return ['status' => 'error', 'message' => 'File too large. Max size: 5MB'];
    }

    // Generate unique filename
    $newName = uniqid() . '.' . $fileExt;
    $targetPath = $targetDir . $newName;

    // Move uploaded file
    if (move_uploaded_file($fileTmp, $targetPath)) {
        return ['status' => 'success', 'path' => $targetPath, 'filename' => $newName];
    }

    return ['status' => 'error', 'message' => 'Failed to upload file. Please check directory permissions.'];
}

function validateInput($data, $rules = []) {
    $errors = [];
    foreach ($rules as $field => $rule) {
        if ($rule === 'required' && empty($data[$field])) {
            $errors[] = ucfirst($field) . ' is required';
        }
    }
    return $errors;
}

function sanitizeInput($data) {
    if (is_array($data)) {
        return array_map('sanitizeInput', $data);
    }
    return htmlspecialchars(strip_tags(trim($data)));
}

function getCurrentTimestamp() {
    return date('Y-m-d H:i:s');
}

function generateSlug($string) {
    return strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $string)));
}
?>