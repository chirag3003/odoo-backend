import { db } from "./src/db/connection.ts";
import { users, roles, companies, workflows, expenses, expenseApprovals } from "./src/db/schema/index.ts";
import { AuthService } from "./src/services/auth.service.ts";
import { ExpenseService } from "./src/services/expense.service.ts";
import { WorkflowService } from "./src/services/workflow.service.ts";
import { eq, and } from "drizzle-orm";

async function run() {
  try {
    console.log("Creating users...");
    const { user: admin } = await AuthService.register({
      name: "Workflow Admin",
      email: `admin_${Date.now()}@test.com`,
      password: "password123",
      companyName: `Company ${Date.now()}`,
      countryCode: "US",
      defaultCurrency: "USD"
    });

    const [employeeRole] = await db.select().from(roles).where(and(eq(roles.name, "EMPLOYEE"), eq(roles.companyId, admin.companyId)));
    const [managerRole] = await db.select().from(roles).where(and(eq(roles.name, "MANAGER"), eq(roles.companyId, admin.companyId)));

    // create manager
    const [manager] = await db.insert(users).values({
      companyId: admin.companyId,
      name: "Manager Bob",
      email: `manager_${Date.now()}@test.com`,
      password: "hashed",
      roleId: managerRole.id
    }).returning();

    // create employee reporting to manager
    const [employee] = await db.insert(users).values({
      companyId: admin.companyId,
      name: "Employee Alice",
      email: `employee_${Date.now()}@test.com`,
      password: "hashed",
      roleId: employeeRole.id,
      managerId: manager.id
    }).returning();

    console.log("Creating workflow...");
    const wf = await WorkflowService.create(admin.companyId, {
      name: "Standard Flow",
      isManagerApprover: true,
      isActive: true,
      steps: [
        {
          sequenceOrder: 1, // step 1: manager approval handled implicitly by isManagerApprover
          rules: []
        },
        {
          sequenceOrder: 2, // step 2: specific user (admin)
          rules: [{ ruleType: "specific", approverIds: [admin.id] }]
        }
      ]
    });

    console.log("Submitting expense...");
    const exp = await ExpenseService.create(employee.id, {
      amount: "100.00",
      currency: "USD",
      merchant: "Uber",
      description: "Ride to airport"
    });

    console.log("Initial state:", exp.currentStep);
    
    // Check pending approvals for step 1
    let approvals = await db.select().from(expenseApprovals).where(eq(expenseApprovals.expenseId, exp.id));
    console.log("Step 1 Approvers:", approvals.map(a => a.approverId === manager.id ? "Manager" : "Other"));

    // Manager approves
    console.log("Manager approving...");
    let updatedExp = await ExpenseService.processAction(exp.id, manager.id, "APPROVE");
    console.log("State after step 1:", updatedExp.currentStep);
    
    // Admin approves
    approvals = await db.select().from(expenseApprovals).where(and(eq(expenseApprovals.expenseId, exp.id), eq(expenseApprovals.action, "pending")));
    console.log("Step 2 Approvers:", approvals.map(a => a.approverId === admin.id ? "Admin" : "Other"));
    
    console.log("Admin approving...");
    updatedExp = await ExpenseService.processAction(exp.id, admin.id, "APPROVE");
    console.log("Final state:", updatedExp.currentStep);

    console.log("Cleanup...");
    await db.delete(companies).where(eq(companies.id, admin.companyId));
    
    console.log("SUCCESS");
    process.exit(0);
  } catch(e) {
    console.error(e);
    process.exit(1);
  }
}

run();
