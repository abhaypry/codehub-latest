<?php
/**
 * Login tokens for the CodeHub API (JWT, HS256, no libraries needed).
 *
 *   create_token($userId)  call after a successful login or register
 *   require_auth()         call at the top of every private endpoint;
 *                          returns the logged-in user's id or stops with 401
 *
 * Needs an APP_SECRET environment variable of at least 32 characters.
 */

const TOKEN_LIFETIME = 7 * 24 * 60 * 60; // 7 days

function app_secret(): string {
    $secret = getenv('APP_SECRET') ?: '';
    if (strlen($secret) < 32) {
        error_log('APP_SECRET is missing or shorter than 32 characters');
        auth_fail(500, 'Server configuration error');
    }
    return $secret;
}

function auth_fail(int $status, string $message): never {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => $message]);
    exit;
}

function base64url_encode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string {
    return (string) base64_decode(strtr($data, '-_', '+/'), true);
}

function sign_token(string $unsigned): string {
    return base64url_encode(hash_hmac('sha256', $unsigned, app_secret(), true));
}

function create_token(int $userId): string {
    $header  = base64url_encode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payload = base64url_encode(json_encode([
        'sub' => $userId,
        'iat' => time(),
        'exp' => time() + TOKEN_LIFETIME,
    ]));
    return "$header.$payload." . sign_token("$header.$payload");
}

/** Returns the user id, or null if the token is forged, malformed or expired. */
function verify_token(string $token): ?int {
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    [$header, $payload, $signature] = $parts;

    // Always HS256: the token's own "alg" header is never trusted
    if (!hash_equals(sign_token("$header.$payload"), $signature)) return null;

    $claims = json_decode(base64url_decode($payload), true);
    if (!is_array($claims) || !is_int($claims['sub'] ?? null) || !is_int($claims['exp'] ?? null)) return null;
    return $claims['exp'] > time() ? $claims['sub'] : null;
}

function require_auth(): int {
    // Apache can move or hide the header, so check each place it may appear
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        $header = array_change_key_case(getallheaders())['authorization'] ?? '';
    }
    $userId = preg_match('/^Bearer\s+(\S+)$/i', $header, $m) ? verify_token($m[1]) : null;
    return $userId ?? auth_fail(401, 'Please log in again');
}
