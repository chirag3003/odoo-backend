# Expenses API

## Submit an Expense

Submit a new expense. It will be automatically routed through the active workflow engine to determine the pending approvers.

**Endpoint:** `POST /api/expenses`  
**Access:** Protected (JWT)

### Request Body
```json
{
  "amount": "150.50",
  "currency": "USD",
  "category": "Travel",
  "merchant": "Uber",
  "description": "Ride to airport",
  "receiptUrl": "https://s3.bucket/receipts/123.jpg",
  "lineItems": [
    {
      "description": "Base fare",
      "amount": "120.00",
      "type": "receipt"
    },
    {
      "description": "Tip",
      "amount": "30.50",
      "type": "tip"
    }
  ]
}
```

### Response
```json
{
  "success": true,
  "message": "Expense created successfully",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "workflowId": "uuid",
    "currentStepId": "uuid",
    "amount": "150.50",
    "currency": "USD",
    "category": "Travel",
    "merchant": "Uber",
    "description": "Ride to airport",
    "receiptUrl": "https://s3.bucket/receipts/123.jpg",
    "currentStep": "pending_approval",
    "createdAt": "2024-03-29T...",
    "updatedAt": "2024-03-29T..."
  }
}
```

---

## List My Expenses

Retrieve a paginated list of all expenses submitted by the currently authenticated user.

**Endpoint:** `GET /api/expenses`  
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
        "amount": "150.50",
        "currency": "USD",
        "merchant": "Uber",
        "description": "Ride to airport",
        "currentStep": "pending_approval",
        "createdAt": "2024-03-29T...",
        "currentStepSequence": 1
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

---

## Get Expense Details

Retrieve the full details of a specific expense, including its line items and audit logs.

**Endpoint:** `GET /api/expenses/:id`  
**Access:** Protected (JWT)

### Response
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "workflowId": "uuid",
    "currentStepId": "uuid",
    "amount": "150.50",
    "currency": "USD",
    "merchant": "Uber",
    "currentStep": "approved",
    "lineItems": [
      {
        "id": "uuid",
        "expenseId": "uuid",
        "description": "Base fare",
        "amount": "120.00",
        "type": "receipt"
      }
    ],
    "logs": [
      {
        "id": "uuid",
        "expenseId": "uuid",
        "actorId": "uuid",
        "action": "APPROVE",
        "comment": "Looks good",
        "createdAt": "2024-03-29T..."
      },
      {
        "id": "uuid",
        "expenseId": "uuid",
        "actorId": "uuid",
        "action": "SUBMITTED",
        "comment": "Expense submitted for approval",
        "createdAt": "2024-03-29T..."
      }
    ]
  }
}
```
