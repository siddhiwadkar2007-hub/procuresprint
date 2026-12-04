<?php
/**
 * ProcureSprint XAMPP Entry Point
 * Ensures the ProcureSprint Node.js server (port 5000) is running whenever XAMPP is on,
 * then routes straight to http://localhost:5000/login.
 */

function isBackendHealthy() {
    $fp = @fsockopen('127.0.0.1', 5000, $errno, $errstr, 0.4);
    if (!$fp) {
        return false;
    }
    fclose($fp);
    return true;
}

if (!isBackendHealthy()) {
    $nodeExe = 'C:\\Users\\Dell\\nodejs\\node.exe';
    $serverScript = __DIR__ . DIRECTORY_SEPARATOR . 'backend' . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR . 'server.js';
    $logFile = __DIR__ . DIRECTORY_SEPARATOR . 'backend' . DIRECTORY_SEPARATOR . 'server.log';

    if (file_exists($nodeExe) && file_exists($serverScript)) {
        if (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
            $cmd = 'cmd /c start "" /B "' . $nodeExe . '" "' . $serverScript . '" > "' . $logFile . '" 2>&1';
            @pclose(@popen($cmd, 'r'));
        } else {
            @exec(escapeshellcmd($nodeExe) . ' ' . escapeshellarg($serverScript) . ' > ' . escapeshellarg($logFile) . ' 2>&1 &');
        }

        for ($i = 0; $i < 25; $i++) {
            usleep(400000);
            if (isBackendHealthy()) {
                break;
            }
        }
    }
}

$target = 'http://localhost:5000/login';
if (isset($_GET['admin'])) {
    $target = 'http://localhost:5000/admin/login';
}

if (isBackendHealthy()) {
    header('Location: ' . $target, true, 302);
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>ProcureSprint Startup Notice</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F2F5F9; color: #102B4E; padding: 40px; }
    .box { max-width: 560px; margin: 40px auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 28px; }
    h1 { margin-top: 0; font-size: 20px; }
    code { background: #F2F5F9; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="box">
    <h1>ProcureSprint Backend Is Not Running Yet</h1>
    <p>Please verify that <strong>MySQL</strong> is started inside the XAMPP Control Panel, then refresh this page.</p>
    <p>If it still does not start, double-click <code>d:\xampp\htdocs\ProcureSpirint\Start-ProcureSprint.bat</code>.</p>
  </div>
</body>
</html>
