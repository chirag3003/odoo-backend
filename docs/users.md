# Users API

## List Users

Retrieve a paginated list of all users in the authenticated user's company.

**Endpoint:** `GET /api/users`  
**Access:** Protected (JWT)
**Query Parameters:**
- `page` (optional): Default 1
- `limit` (optional): Default 10

### Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Manager Bob",
        "email": "bob@acme.com",
        "role": {
          "id": "uuid",
          "name": "MANAGER"
        },
        "manager": null
      },
      {
        "id": "uuid",
        "name": "Employee Alice",
        "email": "alice@acme.com",
        "role": {
          "id": "uuid",
          "name": "EMPLOYEE"
        },
        "manager": {
          "id": "uuid",
          "name": "Manager Bob"
        }
      }
    ],
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

---

## Get Current User Profile

Retrieve the profile of the currently authenticated user.

**Endpoint:** `GET /api/users/me`  
**Access:** Protected (JWT)

### Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": "uuid",
    "companyId": "uuid",
    "name": "Employee Alice",
    "email": "alice@acme.com",
    "roleId": "uuid",
    "managerId": "uuid",
    "createdAt": "2024-03-29T..."
  }
}
```
