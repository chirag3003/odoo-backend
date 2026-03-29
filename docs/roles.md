# Roles API

## List Roles

Retrieve all roles within the authenticated user's company.

**Endpoint:** `GET /api/roles`  
**Access:** Protected (JWT)

### Response
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": "uuid",
      "companyId": "uuid",
      "name": "ADMIN",
      "isProtected": true,
      "createdAt": "2024-03-29T..."
    },
    {
      "id": "uuid",
      "companyId": "uuid",
      "name": "MANAGER",
      "isProtected": false,
      "createdAt": "2024-03-29T..."
    }
  ]
}
```

---

## Create Custom Role

Create a new role for the company. Only users with the ADMIN role can do this.

**Endpoint:** `POST /api/roles`  
**Access:** Protected (ADMIN only)

### Request Body
```json
{
  "name": "CFO"
}
```

### Response
```json
{
  "success": true,
  "message": "Role created successfully",
  "data": {
    "id": "uuid",
    "companyId": "uuid",
    "name": "CFO",
    "isProtected": false,
    "createdAt": "2024-03-29T..."
  }
}
```

---

## Delete Role

Deletes a custom role. Protected roles like `ADMIN` cannot be deleted.

**Endpoint:** `DELETE /api/roles/:id`  
**Access:** Protected (ADMIN only)

### Response (Success)
```json
{
  "success": true,
  "message": "Role deleted successfully",
  "data": null
}
```

### Response (Protected Role Error)
```json
{
  "success": false,
  "message": "The \"ADMIN\" role is protected and cannot be deleted",
  "data": null,
  "errors": []
}
```
