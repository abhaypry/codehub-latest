# Securing the PHP API

The frontend already supports login tokens. It starts sending them as soon as
`login.php` and `register.php` return a `token`. Until the steps below are done,
the API is **not** protected by them. Requires PHP 8.1+.

## 1. Add the helper and secret

Copy `auth.php` next to `config.php`. Generate a secret:

```bash
php -r "echo bin2hex(random_bytes(32));"
```

Save it as `APP_SECRET` in Railway's service variables. Never commit it.

## 2. Allow the header in `config.php`

Browsers send an `OPTIONS` request first. It must be answered before any auth check:

```php
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
```

`Access-Control-Allow-Origin` should be your site's exact URL, not `*`.

## 3. Protect the private endpoints

Do this **before** step 4, but deploy steps 2 to 4 together. Users who are already
logged in have no token, so they must log out and in once.

```php
require_once 'config.php';
require_once 'auth.php';
$user_id = require_auth(); // replaces the user_id from $_GET or the JSON body
```

| Endpoint | Change |
|---|---|
| `get_user_courses`, `enroll_courses`, `get_quests`, `get_following`, `get_followers`, `search_users`, `check_username`, `start_trial` | Use `$user_id` from the token |
| `update_avatar`, `update_banner`, `update_profile`, `deduct_hearts`, `update_hearts` | Use `$user_id` from the token |
| `get_lessons` | Use the token whenever a `user_id` is sent |
| `follow_user` | Use the token for `follower_id` |
| `get_profile` | Use the token; never return `password` |
| `validate_quiz` | Use the token; award XP only on the first pass |
| `save_progress` | Use the token; ignore the sent `score`, read XP from `lessons.xp_reward`, award once per lesson |
| `claim_quest` | Use the token; ignore the sent `xp`, look it up on the server, check the quest is complete and unclaimed |
| `update_hearts` (refill) | Check on the server that a refill is due |

`register`, `login`, `get_courses` and `get_leaderboard` stay public. `get_quiz`
must not return `correct_option`.

## 4. Return the token from `login.php` and `register.php`

```php
echo json_encode(['success' => true, 'user' => $user, 'token' => create_token((int) $user['id'])]);
```

## 5. Check the basics

- `password_hash()` on register and `password_verify()` on login
- Prepared statements for every query that uses input
- `unset($user['password'])` before returning a user
- A limit on repeated failed logins
