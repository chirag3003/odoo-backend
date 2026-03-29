# Authentication API

## Register a New Company & User

Creates a new company, sets up default roles (ADMIN, MANAGER, EMPLOYEE), and registers the first user as an ADMIN.

**Endpoint:** `POST /api/auth/register`  
**Access:** Public

### Request Body
```json
{
  "name": "John Doe",
  "email": "john@acme.com",
  "password": "strongPassword123!",
  "companyName": "Acme Corp",
  "countryCode": "US",
  "defaultCurrency": "USD"
}
```

### Response
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "uuid",
      "companyId": "uuid",
      "name": "John Doe",
      "email": "john@acme.com",
      "roleId": "uuid",
      "createdAt": "2024-03-29T..."
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

---

## Log In

Authenticate an existing user.

**Endpoint:** `POST /api/auth/login`  
**Access:** Public

### Request Body
```json
{
  "email": "john@acme.com",
  "password": "strongPassword123!"
}
```

### Response
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "companyId": "uuid",
      "name": "John Doe",
      "email": "john@acme.com",
      "roleId": "uuid"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```
