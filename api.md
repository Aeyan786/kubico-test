# Kubico API Reference

The backend for both frontends:

- **Kubico Studio**, used by `admin` and `staff`
- **My Kubico**, used by `client`

Each endpoint below lists who can call it, what it expects and what it returns.

---

## Contents

1. [Basics](#basics)
2. [Endpoint summary](#endpoint-summary)
3. [Auth](#auth)
4. [Staff (admin only)](#staff-admin-only)
5. [Clients (Studio)](#clients-studio)
6. [Projects (Studio)](#projects-studio)
7. [My Kubico (client portal)](#my-kubico-client-portal)
8. [Health](#health)
9. [Flows: set password, reset password, token refresh](#flows)

---

## Basics

### Base URL

All paths start with `/api`, for example `http://localhost:5000/api/auth/login`.

### Requests

- Send JSON with the header `Content-Type: application/json`.
- Protected endpoints need this header:

  ```
  Authorization: Bearer <access_token>
  ```

  `access_token` comes from [`POST /api/auth/login`](#post-apiauthlogin).
- Unknown fields in a request body are ignored. For example, sending `role` or `is_active` when creating staff has no effect.

### Success response

```json
{
  "success": true,
  "data": { }
}
```

`data` is an object or an array, depending on the endpoint.

### Error response

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "email", "message": "Enter a valid email address" }
    ]
  }
}
```

`details` appears only on validation errors (`400`). It lists every invalid field at once.

### Status codes

| Code | Meaning |
|---|---|
| `200` | OK |
| `201` | Created |
| `400` | Validation failed, or a business rule was broken |
| `401` | No token, or the token is invalid or expired. Refresh the session or sign in again. |
| `403` | Signed in, but not allowed (wrong role, deactivated account, wrong portal) |
| `404` | Record or route not found |
| `409` | Conflict (email already used, client still has projects) |
| `429` | Too many attempts (rate limit) |
| `500` | Server error. The message is always `Internal server error`. |

### Errors that any protected endpoint can return

| Code | `error.message` |
|---|---|
| `401` | `Authentication required` (no `Authorization` header) |
| `401` | `Invalid or expired session` |
| `403` | `This account is not set up for Kubico` (the login has no profile) |
| `403` | `This account has been deactivated` |
| `403` | `You do not have permission to perform this action` (wrong role) |
| `400` | `Validation failed` with `details: [{ "field": "id", ... }]` when `:id` is not a valid UUID |

### Field rules

| Field | Rule |
|---|---|
| `email` | Valid email, max 254 chars. Spaces are trimmed and it is stored in **lowercase**. |
| `full_name`, `client_name` | 2–120 chars |
| `phone`, `client_phone` | 7–20 chars. Digits, spaces, `-`, `(`, `)` and an optional leading `+`. |
| `password`, `new_password` | 8–72 chars |
| `start_date`, `end_date` | `YYYY-MM-DD`. `end_date` must be on or after `start_date`. |
| `name` (project) | 2–200 chars |
| `location` | 2–300 chars |
| `status` | `upcoming` \| `in_progress` \| `on_hold` \| `completed` |
| `portal` | `studio` \| `my-kubico` |
| `:id` (URL) | UUID |

---

## Endpoint summary

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Sign in to a portal |
| POST | `/api/auth/refresh` | Public | Get a new access token |
| POST | `/api/auth/logout` | Signed in | Sign out |
| GET | `/api/auth/me` | Signed in | Current user |
| POST | `/api/auth/forgot-password` | Public | Email a password reset link |
| POST | `/api/auth/reset-password` | Public (email-link token) | Set a password from an invite or reset link |
| PATCH | `/api/auth/password` | Signed in | Change password |
| POST | `/api/staff` | Admin | Create staff and send an invite |
| GET | `/api/staff` | Admin | List staff |
| GET | `/api/staff/:id` | Admin | Get one staff member |
| PATCH | `/api/staff/:id` | Admin | Update staff details |
| PATCH | `/api/staff/:id/status` | Admin | Deactivate or reactivate staff |
| DELETE | `/api/staff/:id` | Admin | Delete staff |
| POST | `/api/clients` | Admin, Staff | Create a client and send an invite |
| GET | `/api/clients` | Admin, Staff | List clients |
| GET | `/api/clients/:id` | Admin, Staff | Get a client with their projects |
| PATCH | `/api/clients/:id` | Admin, Staff | Update a client |
| DELETE | `/api/clients/:id` | Admin, Staff | Delete a client |
| POST | `/api/projects` | Admin, Staff | Create a project (links or creates the client) |
| GET | `/api/projects` | Admin, Staff | List projects |
| GET | `/api/projects/:id` | Admin, Staff | Get a project |
| PATCH | `/api/projects/:id` | Admin, Staff | Update a project |
| DELETE | `/api/projects/:id` | Admin, Staff | Delete a project |
| GET | `/api/portal/me` | Client | Own client details |
| GET | `/api/portal/projects` | Client | Own projects |
| GET | `/api/portal/projects/:id` | Client | One of their own projects |
| GET | `/api/health` | Public | Health check |

---

## Auth

### POST /api/auth/login

Signs a user in to one portal. Admin and staff can only sign in to `studio`; clients can only sign in to `my-kubico`.

**Auth:** public. **Rate limit:** 10 failed attempts per 15 minutes per IP.

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | yes | The login email (there is no username) |
| `password` | string | yes | |
| `portal` | string | yes | `studio` or `my-kubico` |

```json
{
  "email": "admin@kubico.com",
  "password": "AdminPass1!",
  "portal": "studio"
}
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "session": {
      "access_token": "eyJhbGciOi...",
      "refresh_token": "kq2nV0p1...",
      "token_type": "bearer",
      "expires_in": 3600,
      "expires_at": 1764873600
    },
    "user": {
      "id": "6f1c2b9e-1f0a-4c55-9d43-2b7f8f0a1e11",
      "role": "admin",
      "full_name": "Kubico Admin",
      "email": "admin@kubico.com",
      "phone": null
    }
  }
}
```

- `expires_in` is in seconds.
- `expires_at` is a Unix timestamp in seconds.
- For a client, `user` also has `client_id`:

```json
"user": {
  "id": "0b7d...e2",
  "role": "client",
  "full_name": "Ann Client",
  "email": "ann@example.com",
  "phone": "+44 1234 567890",
  "client_id": "9a41...c0"
}
```

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `401` | `Invalid email or password` |
| `403` | `This account has been deactivated` |
| `403` | `This account cannot sign in to this portal` (e.g. a client signing in to `studio`) |
| `429` | `Too many attempts. Please try again later` |

---

### POST /api/auth/refresh

Exchanges a refresh token for a new session. **Refresh tokens are single-use:** always store the new `refresh_token` from the response.

**Auth:** public.

**Request body**

| Field | Type | Required |
|---|---|---|
| `refresh_token` | string | yes |

```json
{ "refresh_token": "kq2nV0p1..." }
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "session": {
      "access_token": "eyJhbGciOi...",
      "refresh_token": "Zt8m1Qw3...",
      "token_type": "bearer",
      "expires_in": 3600,
      "expires_at": 1764877200
    }
  }
}
```

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `401` | `Session expired. Please sign in again` |

---

### POST /api/auth/logout

Ends the current session.

**Auth:** any signed-in user. **Body:** none.

**Response `200`**

```json
{ "success": true, "data": { "message": "Signed out" } }
```

---

### GET /api/auth/me

Returns the signed-in user, in the same shape as `user` in the login response.

**Auth:** any signed-in user.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "id": "a3e0...91",
    "role": "staff",
    "full_name": "Sam Staff",
    "email": "sam@kubico.com",
    "phone": "+44 7700 900123"
  }
}
```

---

### POST /api/auth/forgot-password

Emails a password reset link. The response is the same whether or not the email exists, so it can't be used to discover accounts.

- The link opens `<portal URL>/reset-password`.
- See [Reset password flow](#reset-password-flow).

**Auth:** public. **Rate limit:** 5 requests per 15 minutes per IP.

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | yes | |
| `portal` | string | yes | `studio` or `my-kubico`. Decides which site the email link opens. |

```json
{ "email": "ann@example.com", "portal": "my-kubico" }
```

**Response `200`** (always)

```json
{
  "success": true,
  "data": {
    "message": "If an account exists for this email, a password reset link has been sent."
  }
}
```

**Errors:** `400 Validation failed`, `429 Too many attempts. Please try again later`.

---

### POST /api/auth/reset-password

Sets a new password using the token from an email link. It is used for both:

- the **invite** link, on the `/set-password` page (first password for new staff and clients)
- the **forgot-password** link, on the `/reset-password` page

A normal sign-in token is rejected here. Signed-in users change their password with [`PATCH /api/auth/password`](#patch-apiauthpassword).

**Auth:** public. **Rate limit:** 10 requests per 15 minutes per IP.

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `access_token` | string | yes | Taken from the email link's URL (see [Flows](#flows)) |
| `password` | string | yes | 8–72 chars |

```json
{
  "access_token": "eyJhbGciOi...",
  "password": "MyNewPass123"
}
```

**Response `200`**

```json
{ "success": true, "data": { "message": "Password set. You can now sign in." } }
```

The link's session ends afterwards. Send the user to the login page.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `400` | Supabase's password-strength message, if the project enforces stronger passwords |
| `401` | `This link is invalid or has expired. Please request a new one` |
| `403` | `This account cannot set a password` (deactivated or not set up) |
| `429` | `Too many attempts. Please try again later` |

---

### PATCH /api/auth/password

Changes the signed-in user's password. The current session stays valid.

**Auth:** any signed-in user. **Rate limit:** 10 failed attempts per 15 minutes per IP.

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `current_password` | string | yes | |
| `new_password` | string | yes | 8–72 chars, must differ from `current_password` |

```json
{
  "current_password": "OldPass123",
  "new_password": "NewPass456"
}
```

**Response `200`**

```json
{ "success": true, "data": { "message": "Password updated" } }
```

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `400` | `Current password is incorrect` |
| `429` | `Too many attempts. Please try again later` |

---

## Staff (admin only)

All staff endpoints need an **admin** token. Staff and clients get `403`.

**Staff object**

```json
{
  "id": "a3e0c1d2-7b8f-4e6a-9c10-2d3e4f5a6b7c",
  "role": "staff",
  "full_name": "Sam Staff",
  "email": "sam@kubico.com",
  "phone": "+44 7700 900123",
  "is_active": true,
  "created_at": "2026-12-03T10:15:30.123456+00:00",
  "updated_at": "2026-12-03T10:15:30.123456+00:00"
}
```

---

### POST /api/staff

Creates a staff member and emails them an invite. The invite link opens `<STUDIO_URL>/set-password`, where they choose their own password. They can't sign in until they do.

**Request body**

| Field | Type | Required |
|---|---|---|
| `full_name` | string | yes |
| `email` | string | yes |
| `phone` | string | yes |

```json
{
  "full_name": "Sam Staff",
  "email": "sam@kubico.com",
  "phone": "+44 7700 900123"
}
```

**Response `201`:** the staff object.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `409` | `A user with this email already exists` (any staff, client or admin login) |
| `429` | `Too many emails have been sent. Please try again later` (Supabase email limit) |

---

### GET /api/staff

Lists all staff, newest first. Admin accounts are not included.

**Response `200`:** an array of staff objects.

---

### GET /api/staff/:id

**Response `200`:** the staff object.

**Errors:** `404 Staff member not found`.

---

### PATCH /api/staff/:id

Updates staff details. Send at least one field.

Changing `email` also changes the email they sign in with, immediately and without a confirmation email.

**Request body** (all optional, at least one required)

| Field | Type |
|---|---|
| `full_name` | string |
| `email` | string |
| `phone` | string |

```json
{ "phone": "+44 7700 900999" }
```

**Response `200`:** the updated staff object.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` (including `Provide at least one field to update`) |
| `404` | `Staff member not found` |
| `409` | `A user with this email already exists` |

---

### PATCH /api/staff/:id/status

Deactivates or reactivates a staff member.

- **Deactivating** blocks their API access immediately, and they can no longer sign in or refresh their session.
- **Reactivating** restores access with their existing password.

**Request body**

| Field | Type | Required |
|---|---|---|
| `is_active` | boolean | yes |

```json
{ "is_active": false }
```

**Response `200`:** the updated staff object (with `is_active` changed).

**Errors:** `400 Validation failed`, `404 Staff member not found`.

---

### DELETE /api/staff/:id

Permanently deletes the staff member and their login. Clients and projects they created are kept.

**Response `200`**

```json
{ "success": true, "data": { "id": "a3e0c1d2-7b8f-4e6a-9c10-2d3e4f5a6b7c" } }
```

**Errors:** `404 Staff member not found`.

---

## Clients (Studio)

**Auth:** admin or staff. Clients get `403`.

**Client object**

```json
{
  "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c",
  "user_id": "0b7d5e6f-1a2b-4c3d-9e8f-7a6b5c4d3e2f",
  "full_name": "Ann Client",
  "email": "ann@example.com",
  "phone": "+44 1234 567890",
  "created_at": "2026-12-03T11:00:00.000000+00:00",
  "updated_at": "2026-12-03T11:00:00.000000+00:00"
}
```

`user_id` is the client's My Kubico login.

---

### POST /api/clients

Creates a client and emails them a My Kubico invite. The link opens `<PORTAL_URL>/set-password`.

You can also create clients automatically through [`POST /api/projects`](#post-apiprojects).

**Request body**

| Field | Type | Required |
|---|---|---|
| `full_name` | string | yes |
| `email` | string | yes |
| `phone` | string | yes |

```json
{
  "full_name": "Ann Client",
  "email": "ann@example.com",
  "phone": "+44 1234 567890"
}
```

**Response `201`:** the client object.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `409` | `A client with this email already exists` |
| `409` | `A user with this email already exists` (the email belongs to a staff or admin login) |
| `429` | `Too many emails have been sent. Please try again later` |

---

### GET /api/clients

Lists all clients, newest first.

**Response `200`:** an array of client objects.

---

### GET /api/clients/:id

Returns the client with all of their projects.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c",
    "user_id": "0b7d5e6f-1a2b-4c3d-9e8f-7a6b5c4d3e2f",
    "full_name": "Ann Client",
    "email": "ann@example.com",
    "phone": "+44 1234 567890",
    "created_at": "2026-12-03T11:00:00.000000+00:00",
    "updated_at": "2026-12-03T11:00:00.000000+00:00",
    "projects": [
      {
        "id": "c5d6e7f8-...",
        "name": "Loft conversion",
        "location": "12 High Street, Leeds",
        "start_date": "2026-01-10",
        "end_date": "2026-06-30",
        "status": "in_progress",
        "created_at": "2026-12-03T11:00:01.000000+00:00",
        "updated_at": "2026-12-03T12:00:00.000000+00:00"
      }
    ]
  }
}
```

**Errors:** `404 Client not found`.

---

### PATCH /api/clients/:id

Updates client details. Send at least one field. Changing `email` also changes their My Kubico login email.

**Request body** (all optional, at least one required)

| Field | Type |
|---|---|
| `full_name` | string |
| `email` | string |
| `phone` | string |

```json
{ "phone": "+44 1111 222333" }
```

**Response `200`:** the updated client object.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` |
| `404` | `Client not found` |
| `409` | `A client with this email already exists` |
| `409` | `A user with this email already exists` |

---

### DELETE /api/clients/:id

Deletes the client and their My Kubico login. This is **refused while the client still has projects**, so delete those first.

**Response `200`**

```json
{ "success": true, "data": { "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c" } }
```

**Errors**

| Code | `error.message` |
|---|---|
| `404` | `Client not found` |
| `409` | `This client still has 2 project(s). Delete those first` |

---

## Projects (Studio)

**Auth:** admin or staff. Clients get `403`.

**Project object**

```json
{
  "id": "c5d6e7f8-9a0b-4c1d-8e2f-3a4b5c6d7e8f",
  "name": "Loft conversion",
  "location": "12 High Street, Leeds",
  "start_date": "2026-01-10",
  "end_date": "2026-06-30",
  "status": "upcoming",
  "created_at": "2026-12-03T11:00:01.000000+00:00",
  "updated_at": "2026-12-03T11:00:01.000000+00:00",
  "client": {
    "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c",
    "full_name": "Ann Client",
    "email": "ann@example.com",
    "phone": "+44 1234 567890"
  }
}
```

---

### POST /api/projects

Creates a project. The client is found by `client_email`:

- **A client with that email exists:** the project is linked to them. `client_name` and `client_phone` are ignored, and the existing details are not overwritten.
- **No client with that email:** a new client is created and emailed a My Kubico invite.

**Request body**

| Field | Type | Required | Notes |
|---|---|---|---|
| `client_name` | string | yes | |
| `client_email` | string | yes | Used to find or create the client |
| `client_phone` | string | yes | |
| `name` | string | yes | Project name |
| `location` | string | yes | |
| `start_date` | string | yes | `YYYY-MM-DD` |
| `end_date` | string | yes | `YYYY-MM-DD`, on or after `start_date` |
| `status` | string | no | Defaults to `upcoming` |

```json
{
  "client_name": "Ann Client",
  "client_email": "ann@example.com",
  "client_phone": "+44 1234 567890",
  "name": "Loft conversion",
  "location": "12 High Street, Leeds",
  "start_date": "2026-01-10",
  "end_date": "2026-06-30",
  "status": "upcoming"
}
```

**Response `201`:** the project object plus `client_created`, which is `true` when a new client was created and invited.

```json
{
  "success": true,
  "data": {
    "id": "c5d6e7f8-9a0b-4c1d-8e2f-3a4b5c6d7e8f",
    "name": "Loft conversion",
    "location": "12 High Street, Leeds",
    "start_date": "2026-01-10",
    "end_date": "2026-06-30",
    "status": "upcoming",
    "created_at": "2026-12-03T11:00:01.000000+00:00",
    "updated_at": "2026-12-03T11:00:01.000000+00:00",
    "client": {
      "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c",
      "full_name": "Ann Client",
      "email": "ann@example.com",
      "phone": "+44 1234 567890"
    },
    "client_created": true
  }
}
```

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed`, e.g. `{ "field": "end_date", "message": "end_date must be on or after start_date" }` |
| `409` | `A user with this email already exists` (the email belongs to a staff or admin login) |
| `429` | `Too many emails have been sent. Please try again later` |

---

### GET /api/projects

Lists all projects with their client, newest first.

**Response `200`:** an array of project objects.

---

### GET /api/projects/:id

**Response `200`:** the project object.

**Errors:** `404 Project not found`.

---

### PATCH /api/projects/:id

Updates project details. Send at least one field.

- If only one date is sent, it is checked against the stored other date.
- To change the client's details, use [`PATCH /api/clients/:id`](#patch-apiclientsid).
- A project can't be moved to a different client.

**Request body** (all optional, at least one required)

| Field | Type | Notes |
|---|---|---|
| `name` | string | |
| `location` | string | |
| `start_date` | string | `YYYY-MM-DD` |
| `end_date` | string | `YYYY-MM-DD` |
| `status` | string | `upcoming` \| `in_progress` \| `on_hold` \| `completed` |

```json
{ "status": "in_progress" }
```

**Response `200`:** the updated project object.

**Errors**

| Code | `error.message` |
|---|---|
| `400` | `Validation failed` (including `end_date must be on or after start_date`) |
| `404` | `Project not found` |

---

### DELETE /api/projects/:id

Deletes the project. The client and their login are kept.

**Response `200`**

```json
{ "success": true, "data": { "id": "c5d6e7f8-9a0b-4c1d-8e2f-3a4b5c6d7e8f" } }
```

**Errors:** `404 Project not found`.

---

## My Kubico (client portal)

**Auth:** client only. Admin and staff get `403`.

A client only ever sees their own data. Asking for another client's project returns the same `404` as a project that doesn't exist.

These endpoints can also return `403 No client record is linked to this account`.

---

### GET /api/portal/me

Returns the signed-in client's own details.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "id": "9a41b7c2-3d4e-4f5a-8b6c-7d8e9f0a1b2c",
    "full_name": "Ann Client",
    "email": "ann@example.com",
    "phone": "+44 1234 567890",
    "created_at": "2026-12-03T11:00:00.000000+00:00"
  }
}
```

---

### GET /api/portal/projects

Lists the client's own projects, latest `start_date` first.

**Response `200`**

```json
{
  "success": true,
  "data": [
    {
      "id": "c5d6e7f8-9a0b-4c1d-8e2f-3a4b5c6d7e8f",
      "name": "Loft conversion",
      "location": "12 High Street, Leeds",
      "start_date": "2026-01-10",
      "end_date": "2026-06-30",
      "status": "in_progress",
      "created_at": "2026-12-03T11:00:01.000000+00:00",
      "updated_at": "2026-12-03T12:00:00.000000+00:00"
    }
  ]
}
```

---

### GET /api/portal/projects/:id

Returns one of the client's own projects, with the same fields as an item in the list above.

**Errors:** `404 Project not found` (also for another client's project).

---

## Health

### GET /api/health

**Auth:** public.

**Response `200`**

```json
{ "success": true, "data": { "status": "ok" } }
```

---

## Flows

### Invite / set password flow

New staff and clients get an invite email. They set their first password like this:

1. An admin creates staff (`POST /api/staff`), or a client is created (`POST /api/clients`, or `POST /api/projects` with a new client email).
2. Supabase emails an invite link. When clicked, it opens:
   - `<STUDIO_URL>/set-password#access_token=...&refresh_token=...&type=invite` for staff
   - `<PORTAL_URL>/set-password#...` for clients
3. The frontend's `/set-password` page reads `access_token` from `window.location.hash` and asks for a password.
4. The page calls [`POST /api/auth/reset-password`](#post-apiauthreset-password) with `{ access_token, password }`.
5. On `200`, send the user to the login page.

If the link has expired, Supabase redirects with an error in the hash instead, e.g. `#error=access_denied&error_code=otp_expired&error_description=...`. Show a message, and offer "Forgot password" to get a new link.

### Reset password flow

1. The user submits their email on the "Forgot password" page. The page calls [`POST /api/auth/forgot-password`](#post-apiauthforgot-password) with `{ email, portal }`.
2. Supabase emails a link that opens `<portal URL>/reset-password#access_token=...&type=recovery`.
3. The `/reset-password` page reads `access_token` from the hash and asks for a new password.
4. The page calls [`POST /api/auth/reset-password`](#post-apiauthreset-password), then sends the user to the login page.

### Token refresh

- The `access_token` expires after `expires_in` seconds (1 hour by default).
- Before it expires, or when an API call returns `401 Invalid or expired session`, call [`POST /api/auth/refresh`](#post-apiauthrefresh) with the stored `refresh_token`.
- Store **both** new tokens from the response.
- If refresh returns `401`, send the user back to the login page.
