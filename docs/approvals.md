# Approvals API

## Action an Expense (Approve/Reject)

Processes an approval or rejection for an expense at its current workflow step. The requesting user must be an eligible approver for the current step.

**Endpoint:** `POST /api/approvals/:expenseId/action`  
**Access:** Protected (JWT)

### Request Body
```json
{
  "action": "APPROVE", 
  "comment": "Receipt looks valid."
}
```
*Note: `action` must be either `"APPROVE"` or `"REJECT"`.*

### Response (Success)
```json
{
  "success": true,
  "message": "Action processed successfully",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "workflowId": "uuid",
    "currentStepId": "uuid",
    "amount": "150.50",
    "currency": "USD",
    "currentStep": "approved",
    "createdAt": "2024-03-29T...",
    "updatedAt": "2024-03-29T..."
  }
}
```

### Response (Error - Unauthorized Approver)
```json
{
  "success": false,
  "message": "You are not an eligible approver for this expense's current workflow step",
  "data": null,
  "errors": []
}
```

---

## Override Action (Admin Only)

Force an expense to be Approved or Rejected immediately, bypassing the workflow engine's normal current step requirements. Only users with the `ADMIN` role can bypass workflows.

**Endpoint:** `POST /api/approvals/:expenseId/override`  
**Access:** Protected (ADMIN only)

### Request Body
```json
{
  "action": "APPROVE", 
  "comment": "Emergency bypass approved by CEO"
}
```

### Response
```json
{
  "success": true,
  "message": "Expense manually OVERRIDDEN_APPROVE",
  "data": {
    "id": "uuid",
    "currentStep": "approved"
  }
}
```

---

## My Pending Approvals

Retrieve all expenses that require the authenticated user to take action on, or expenses that the user has already approved/rejected.

**Endpoint:** `GET /api/approvals/pending`  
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
        "userId": "uuid",
        "amount": "150.50",
        "currency": "USD",
        "merchant": "Uber",
        "currentStep": "pending_approval",
        "myApprovalAction": "pending",
        "approvalRequestedAt": "2024-03-29T..."
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 10
  }
}
```

---

## Manager's Team View

Retrieve all expenses submitted by users who directly report to the authenticated manager (where `managerId` matches your user ID), regardless of expense status.

**Endpoint:** `GET /api/approvals/team`  
**Access:** Protected (MANAGER role)
**Query Parameters:**
- `page` (optional): Default 1
- `limit` (optional): Default 10

