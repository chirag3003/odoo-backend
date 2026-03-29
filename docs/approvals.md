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
