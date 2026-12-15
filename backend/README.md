# DiffPulse backend (Laravel API)

Built on **Laravel 12**, so it runs on **PHP 8.2** (the version in XAMPP) and newer.

This folder is the server side of DiffPulse.

- **Step 1 (done):** the Laravel project, the database tables, the models and
  their relationships, demo data and tests.
- **Step 2 (done):** accounts. Sign up, log in, log out and "who am I", using
  Laravel Sanctum login tokens, with every API error in one JSON shape.
- Next: repositories, members and roles (Step 3).

## What you need installed

| Tool | Version | Check with |
|------|---------|------------|
| PHP | 8.2 or newer, with the `pdo_sqlite` (or `pdo_mysql`) extension | `php -v` |
| Composer | 2.x | `composer -V` |

XAMPP's PHP 8.2 works. Composer comes from the Composer-Setup installer on getcomposer.org;
point it at `C:\xampp\php\php.exe` when it asks.

## Run it (SQLite, no database server needed)

Open this `backend` folder in VS Code, then in the terminal (Ctrl + `):

```bash
composer install                 # downloads Laravel and the other libraries into vendor/
cp .env.example .env             # Windows CMD: copy .env.example .env
php artisan key:generate         # creates the secret APP_KEY in .env
php artisan migrate --seed       # creates database/database.sqlite, the tables and demo data
php artisan test                 # runs the 26 tests, all should pass
```

When `php artisan migrate` asks to create the SQLite file, answer **yes**.

**If you see "could not find driver":** XAMPP ships with SQLite switched off.
Open `C:\xampp\php\php.ini`, find the lines `;extension=pdo_sqlite` and
`;extension=sqlite3`, delete the `;` at the start of both, save, close and reopen
the VS Code terminal, and run the migrate command again. (Or use MySQL, below.)

To wipe everything and start again: `php artisan migrate:fresh --seed`

### Updating from Step 1

If Step 1 already runs on your computer, you don't need the full setup again. After copying the new files:

```bash
composer install                 # installs the new library, Laravel Sanctum
php artisan migrate:fresh --seed # rebuilds the tables, now including personal_access_tokens
php artisan test                 # 26 tests should pass
```

Also add these two lines to your own `.env` (they are already in `.env.example`):

```
FRONTEND_URL=http://localhost:5173
SANCTUM_EXPIRATION_MINUTES=10080
```

## Start the API server

```bash
php artisan serve                # the API is now at http://localhost:8000
```

The React app's `.env.development` already points at `http://localhost:8000`.
Set `VITE_USE_MOCKS=false` there to make the frontend use this real API.

## The API so far

| Method | Path | Needs a token? | Body | Success answer |
|--------|------|----------------|------|----------------|
| POST | `/api/auth/register` | no | name, email, password, password_confirmation | 201 `{ token, user }` |
| POST | `/api/auth/login` | no | email, password | 200 `{ token, user }` |
| POST | `/api/auth/logout` | yes | none | 204 (empty) |
| GET | `/api/me` | yes | none | 200 `{ id, name, email }` |

"Needs a token" means the request must send the header
`Authorization: Bearer <token>` (the token comes from register or login).
Login allows 5 tries per minute for the same email.

Every error looks like this:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "Please correct the highlighted fields.",
             "fields": { "email": ["This email is already registered."] } } }
```

| Code | HTTP status | When |
|------|-------------|------|
| VALIDATION_FAILED | 422 | A form field is missing or wrong (`fields` says which) |
| UNAUTHENTICATED | 401 | Wrong email or password, or no or expired token |
| RATE_LIMITED | 429 | Too many login attempts |
| FORBIDDEN | 403 | Logged in but not allowed (used from Step 3) |
| NOT_FOUND | 404 | The address or item does not exist |
| SERVER_ERROR | 500 | A bug on the server (details hidden unless APP_DEBUG=true) |

### Try it by hand

With `php artisan migrate:fresh --seed` done and `php artisan serve` running,
open a second terminal (in Git Bash, or use Postman or Thunder Client in VS Code):

```bash
curl -X POST http://localhost:8000/api/auth/login -H "Accept: application/json" \
     -d email=maintainer@diffpulse.test -d password=password
# copy the "token" value from the answer, then:
curl http://localhost:8000/api/me -H "Authorization: Bearer PASTE_TOKEN_HERE"
```

## Look at the data

```bash
php artisan db:show              # lists the tables and their sizes
php artisan db:table findings    # shows the columns of one table
php artisan tinker               # an interactive PHP prompt, then try:
>>> App\Models\Repository::first()->members->pluck('name')
>>> App\Models\Analysis::where('pr_number', 42)->first()->findings->count()
```

In VS Code you can also install the "SQLite Viewer" extension and open
`database/database.sqlite` to browse the tables.

Demo accounts (password `password` for both):
- `maintainer@diffpulse.test`: Maintainer of the demo repository
- `developer@diffpulse.test`: Developer in the demo repository

## Use MySQL instead (XAMPP / phpMyAdmin)

1. Create an empty database called `diffpulse` in phpMyAdmin.
2. In `.env` replace the `DB_` lines with:
   ```
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=diffpulse
   DB_USERNAME=root
   DB_PASSWORD=
   ```
3. Run `php artisan migrate:fresh --seed`.

`database/sql/diffpulse.sql` is a ready-made MySQL dump of the same tables and
demo data (the "database script" the assignment asks for). You can import it in
phpMyAdmin instead of running the migrations.

## Where things are

| Path | What it holds |
|------|---------------|
| `database/migrations/2026_12_15_*` | The 5 DiffPulse tables (the users table is Laravel's own) |
| `app/Models/` | One model class per table, with the relationships |
| `app/Enums/` | The fixed lists of values (roles, statuses, severities, check names) |
| `database/factories/` | Fake-data makers used by tests and the seeder |
| `database/seeders/DatabaseSeeder.php` | The demo data |
| `tests/Feature/DatabaseRelationshipsTest.php` | Tests for the tables and relationships |
| `routes/api.php` | The list of API addresses and which ones need a token |
| `app/Http/Controllers/Api/AuthController.php` | Receives the account requests and sends the answers |
| `app/Http/Requests/Auth/` | Checks the sign-up and login forms (validation) |
| `app/Services/AuthService.php` | The account logic: create user, check password, make or delete tokens |
| `app/Http/Resources/UserResource.php` | Which user fields are sent to the frontend |
| `app/Exceptions/` | The error classes and the one error shape |
| `tests/Feature/AuthTest.php` | Tests for sign up, login, logout and protected routes |
