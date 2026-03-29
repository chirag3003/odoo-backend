# Workflows API

## Create Workflow

Creates a new workflow with sequenced approval steps and rules. Only users with the `ADMIN` role can create workflows.

**Endpoint:** `POST /api/workflows`  
**Access:** Protected (ADMIN only)

### Request Body
```json
{
  "name": "Standard Expense Policy",
  "isManagerApprover": true,
  "isActive": true,
  "steps": [
    {
      "sequenceOrder": 1,
      "rules": []
    },
    {
      "sequenceOrder": 2,
      "rules": [
        {
          "ruleType": "specific",
          "approverIds": ["admin-uuid-here"]
        }
      ]
    },
    {
      "sequenceOrder": 3,
      "rules": [
        {
          "ruleType": "percentage",
          "targetRoleId": "finance-role-uuid-here",
          "threshold": 60.0
        }
      ]
    }
  ]
}
```
**Rule Types:**
- `specific`: Anyone specific user listed in `approverIds` or `targetRoleId` must approve.
- `percentage`: A certain percentage of users with `targetRoleId` must approve.
- `hybrid`: Either a percentage of users OR a specific user must approve.

### Response
```json
{
  "success": true,
  "message": "Workflow created successfully",
  "data": {
    "id": "uuid",
    "companyId": "uuid",
    "name": "Standard Expense Policy",
    "isManagerApprover": true,
    "isActive": true,
    "createdAt": "2024-03-29T...",
    "updatedAt": "2024-03-29T...",
    "steps": [
      {
        "id": "uuid",
        "workflowId": "uuid",
        "sequenceOrder": 1,
        "createdAt": "2024-03-29T...",
        "rules": [
          {
            "id": "uuid",
            "stepId": "uuid",
            "ruleType": "specific",
            "threshold": null,
            "targetRoleId": "uuid",
            "approverIds": ["uuid"],
            "createdAt": "2024-03-29T..."
          }
        ]
      }
    ]
  }
}
```

---

## List Workflows

Retrieve all workflows for the authenticated user's company.

**Endpoint:** `GET /api/workflows`  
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
      "name": "Standard Expense Policy",
      "isManagerApprover": true,
      "isActive": true,
      "createdAt": "2024-03-29T...",
      "updatedAt": "2024-03-29T..."
    }
  ]
}
```
