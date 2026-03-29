# Backend Requirements: Expense Management System

## 1. Overview & Tech Stack
A highly scalable, multi-tenant backend service to manage corporate expense reimbursements. The system handles OCR receipt scanning, dynamic multi-currency conversions, and a robust, automated multi-tier approval workflow engine.

* **Frontend:** Next.js (React) - Keyboard-accessible (Vim-style routing) UI.
* **Backend Runtime:** Bun
* **Database:** PostgreSQL
* **ORM:** Drizzle ORM
* **External APIs:**
  * `restcountries.com` (Country & Currency context)
  * `exchangerate-api.com` (Currency conversion)
  * OCR Provider (e.g., Tesseract.js / Google Cloud Vision)

---

## 2. Core Architectural Concepts

### A. Manager Assignment & Hierarchy
* **Configuration:** Admins configure the organizational chart during user onboarding by assigning a `manager_id` to an `EMPLOYEE` record.
* **Execution:** Employees never select their manager when submitting an expense. If a workflow specifies "Direct Manager Approval," the backend automatically queries the user's `manager_id` and routes the request.

### B. Workflow Engine (Configuration vs. Execution)
* **Configuration (Admin):** Admins create `Workflows` (rulesets) at the Company level. 
* **Execution (System):** The backend automatically applies rules to individual `Expenses` at two trigger points:
  1. **On Submission:** To determine the first approver(s).
  2. **On Action (Approve/Reject):** To evaluate if the expense should advance to the next step, be fully approved, or be rejected.

### C. Multi-Manager & Conditional Logic
An expense can involve multiple managers:
* **Sequential:** Step 1 (Manager) $\rightarrow$ Step 2 (Finance). Advances only when the current step is approved.
* **Percentage Rule (Parallel):** Requires a threshold (e.g., 60% of the Finance Committee must approve).
* **Specific Approver Rule:** A designated role (e.g., CFO) auto-approves or acts as a mandatory gatekeeper.
* **Hybrid:** Combinations of the above (e.g., 60% OR CFO approves).

### D. Multi-Currency Handling
* Employees submit expenses in the transaction currency (e.g., EUR).
* Managers and Admins view expenses converted to the **Company's Default Currency** (e.g., USD) using cached rates from `exchangerate-api.com`.

---

## 3. Database Models (Drizzle / PostgreSQL)

| Model | Core Fields | Relationships & Notes |
| :--- | :--- | :--- |
| **Companies** | `id`, `name`, `default_currency`, `country_code` | 1-to-Many with Users and Workflows. |
| **Users** | `id`, `company_id`, `email`, `role`, `manager_id` | `manager_id` is a self-referencing FK. |
| **Expenses** | `id`, `user_id`, `amount`, `currency`, `category`, `merchant`, `status`, `receipt_url` | `amount` is `decimal(12, 2)`. |
| **Expense_Line_Items** | `id`, `expense_id`, `description`, `amount`, `type` | **NEW:** Supports OCR extracting multiple items from one receipt. |
| **Workflows** | `id`, `company_id`, `name`, `is_manager_approver`, `is_active` | Parent container for a ruleset. |
| **Approval_Steps** | `id`, `workflow_id`, `sequence_order` | Defines the step order (1, 2, 3...). |
| **Approval_Rules** | `id`, `step_id`, `rule_type` (PERCENTAGE, SPECIFIC, HYBRID), `threshold`, `target_role_id` | Defines the specific logic for a step. |
| **Expense_Logs** | `id`, `expense_id`, `actor_id`, `action`, `comment` | Immutable audit trail. |

---

## 4. API Endpoints

### Auth, Company & Users
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registers user & auto-creates Company if first user. | Public |
| `POST` | `/api/auth/login` | Authenticates and returns JWT/Session. | Public |
| `GET` | `/api/company` | Gets company settings (default currency). | Admin/Manager |
| `GET` | `/api/users` | Lists users within the company. | Admin/Manager |
| `POST` | `/api/users` | Creates Employee/Manager and sets roles & `manager_id`. | Admin |

### Expenses & Receipts
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload` | **NEW:** Uploads raw receipt image/PDF to storage. | Employee |
| `POST` | `/api/expenses/ocr` | Processes receipt via OCR; returns populated JSON (incl. line items). | Employee |
| `POST` | `/api/expenses` | Submits a new expense; triggers workflow routing. | Employee |
| `GET` | `/api/expenses` | Gets user's own submitted expenses. | Employee |
| `GET` | `/api/expenses/:id` | Gets expense details, line items, and audit logs. | All roles |

### Approvals, Workflows & Dashboards
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/stats` | **NEW:** Gets KPIs (Total Pending, Total Reimbursed). | Admin/Manager |
| `GET` | `/api/approvals/pending`| Gets expenses currently awaiting the caller's action. | Manager/Admin |
| `GET` | `/api/approvals/team` | **NEW:** Gets all expenses for users reporting to the caller. | Manager |
| `POST` | `/api/approvals/:id/action`| Submits `APPROVE`/`REJECT` with comments. | Manager/Admin |
| `POST` | `/api/expenses/:id/override`| **NEW:** Forces an approval/rejection bypass. | Admin |
| `POST` | `/api/workflows` | Creates a new workflow sequence + rules. | Admin |

### External Integrations (Proxies)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/currencies` | **NEW:** Proxies RestCountries API for safe frontend use. | Authenticated |
| `GET` | `/api/currencies/convert`| **NEW:** Proxies/caches ExchangeRate-API for manager views. | Authenticated |

---

## 5. Background Tasks / Utilities
* **Rate Cacher:** A lightweight script in Bun that fetches rates from `exchangerate-api.com` once daily and stores them in Redis/memory to prevent rate-limiting and latency when managers load their dashboards.
* **Workflow Engine Service:** The core business logic layer. It parses `Approval_Rules` every time an action is taken to resolve state changes securely.
 
---

API: For country and their currency -> https://restcountries.com/v3.1/all?fields=name,currencies
For currency conversions: https://api.exchangerate-api.com/v4/latest/{BASE_CURRENCY}