# API Contract: Authentication

**Domain**: auth
**Base path**: `/api/auth`

All requests and responses use `Content-Type: application/json`.
Sensitive fields (`passwordHash`, internal IDs used for privilege escalation) are never returned.

---

## POST /api/auth/register

Register a new customer account.

**Request body**:
```json
{
  "email": "user@example.com",
  "password": "minLength8"
}
```

**Validation** (Zod — `RegisterSchema`):
- `email`: string, valid email format, max 255 chars
- `password`: string, min 8 chars

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 201 | Account created | `{ "user": { "id": "...", "email": "...", "role": "CUSTOMER" } }` |
| 400 | Validation failure | `{ "errors": { "fieldErrors": { "email": [...], "password": [...] } } }` |
| 409 | Email already registered | `{ "error": "Email already in use" }` |

**Side effects**: Session is created and set as an HttpOnly cookie on 201.

---

## POST /api/auth/login

Authenticate an existing user.

**Request body**:
```json
{
  "email": "user@example.com",
  "password": "their-password"
}
```

**Validation** (`LoginSchema`):
- `email`: string, valid email format
- `password`: string, non-empty

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 200 | Login successful | `{ "user": { "id": "...", "email": "...", "role": "CUSTOMER" } }` |
| 400 | Validation failure | `{ "errors": { ... } }` |
| 401 | Invalid credentials | `{ "error": "Invalid email or password" }` |

**Side effects**: Session cookie set on 200.
**Security note**: 401 message is intentionally generic — do not differentiate between wrong
email vs wrong password.

---

## POST /api/auth/logout

End the authenticated session.

**Request body**: none

**Auth required**: Yes (no-op if already unauthenticated)

**Responses**:

| Status | Body |
|--------|------|
| 200 | `{ "message": "Logged out" }` |

**Side effects**: Session cookie cleared.
