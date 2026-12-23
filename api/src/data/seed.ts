import type { ChecklistItem, System, Task } from "../domain/types";

export interface SeedData {
  systems: System[];
  tasks: Task[];
}

function isoDaysFrom(now: Date, days: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function dateDaysFrom(now: Date, days: number): string {
  return isoDaysFrom(now, days).slice(0, 10);
}

function item(
  id: number,
  text: string,
  done: boolean,
  position: number,
  origin: ChecklistItem["origin"] = "manual",
): ChecklistItem {
  return { id, text, done, origin, position };
}

export function buildSeed(now: Date = new Date()): SeedData {
  const created = (daysAgo: number) => isoDaysFrom(now, -daysAgo);

  const systems: System[] = [
    {
      id: 1,
      name: "Checkout Web",
      devUrl: "https://dev.checkout.example.com",
      stagingUrl: "https://staging.checkout.example.com",
      productionUrl: "https://checkout.example.com",
      createdAt: created(30),
      updatedAt: created(30),
    },
    {
      id: 2,
      name: "Mobile App",
      devUrl: "https://dev.mobile.example.com",
      stagingUrl: "https://staging.mobile.example.com",
      productionUrl: "https://mobile.example.com",
      createdAt: created(30),
      updatedAt: created(30),
    },
    {
      id: 3,
      name: "Admin Panel",
      devUrl: "https://dev.admin.example.com",
      stagingUrl: "https://staging.admin.example.com",
      productionUrl: "https://admin.example.com",
      createdAt: created(30),
      updatedAt: created(30),
    },
  ];

  const tasks: Task[] = [
    {
      id: 1,
      title: "Order total does not update after removing a coupon",
      taskType: "bug",
      testType: "functional",
      systemId: 1,
      priority: "high",
      status: "todo",
      description:
        "Removing an applied coupon leaves the discounted total on screen, so the customer is charged less than the amount shown at payment.",
      externalLink: "https://example.com/issues/coupon-total",
      dueDate: dateDaysFrom(now, 2),
      stepsToReproduce:
        "1. Add any product to the cart.\n2. Apply the coupon WELCOME10.\n3. Remove the coupon.\n4. Check the order total.",
      expectedResult:
        "The total goes back to the full price without the discount.",
      actualResult:
        "The total keeps the discounted value even though no coupon is applied.",
      severity: "high",
      evidenceUrl: "https://example.com/evidence/coupon-total.png",
      assigneeDev: "Alex Developer",
      environment: "staging",
      reproducibility: "always",
      buildVersion: "v2.4.1 (build 1842)",
      deviceInfo: "Chrome 131 on Windows 11",
      checklist: [
        item(1, "Reproduce on staging with a fresh cart", true, 0),
        item(2, "Check the same flow with a percentage and a fixed coupon", false, 1),
        item(3, "Retest after the fix and confirm the charged amount", false, 2),
      ],
      createdAt: created(1),
      updatedAt: created(1),
    },
    {
      id: 2,
      title: "Regression pass on checkout payment methods",
      taskType: "feature",
      testType: "regression",
      systemId: 1,
      priority: "medium",
      status: "todo",
      description:
        "Run the payment regression suite before the next release: card, PIX and boleto, including declined and expired cards.",
      externalLink: "",
      dueDate: dateDaysFrom(now, 5),
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      severity: null,
      evidenceUrl: "",
      assigneeDev: "",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(4, "Credit card approved and declined paths", false, 0),
        item(5, "PIX QR code generation and expiration", false, 1),
        item(6, "Boleto generation and due date", false, 2),
      ],
      createdAt: created(2),
      updatedAt: created(2),
    },
    {
      id: 3,
      title: "Add filter to the listing screen",
      taskType: "feature",
      testType: "functional",
      systemId: 3,
      priority: "high",
      status: "in_progress",
      description:
        "Reference test plan for a new filter on a listing screen. The filter options come from the data, so they are dynamic rather than a fixed list.",
      externalLink: "https://example.com/issues/listing-filter",
      dueDate: dateDaysFrom(now, 1),
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      severity: null,
      evidenceUrl: "",
      assigneeDev: "Alex Developer",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(7, "Existing CRUD around the listing still works", true, 0),
        item(8, "Filter by each available option", true, 1),
        item(9, "Combine the filter with search", true, 2),
        item(10, "Clear the filter and see the full list again", false, 3),
        item(11, "Empty state when no item matches the filter", false, 4),
        item(
          12,
          "Add a new item that should appear in the filter (dynamic options, not a fixed list)",
          false,
          5,
        ),
        item(13, "Edit an item and change its category", false, 6),
        item(14, "Pagination and counts respect the active filter", false, 7),
      ],
      createdAt: created(3),
      updatedAt: created(0),
    },
    {
      id: 4,
      title: "Smoke test the new mobile build before release",
      taskType: "release",
      testType: "smoke",
      systemId: 2,
      priority: "critical",
      status: "in_progress",
      description:
        "Quick smoke pass on the release candidate: login, home, search, cart and checkout on Android and iOS.",
      externalLink: "",
      dueDate: dateDaysFrom(now, 0),
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      severity: null,
      evidenceUrl: "",
      assigneeDev: "",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(15, "Login and logout", true, 0),
        item(16, "Home and search load without errors", true, 1),
        item(17, "Checkout happy path", false, 2),
      ],
      createdAt: created(1),
      updatedAt: created(0),
    },
    {
      id: 5,
      title: "Retest password reset flow on staging",
      taskType: "retest",
      testType: "functional",
      systemId: 1,
      priority: "medium",
      status: "in_review",
      description:
        "The reset link expired too early. A fix is on staging and needs a retest, including the expired-link message.",
      externalLink: "https://example.com/issues/password-reset",
      dueDate: dateDaysFrom(now, 1),
      stepsToReproduce:
        "1. Request a password reset.\n2. Wait 10 minutes.\n3. Open the link from the email.",
      expectedResult: "The link works for 60 minutes, as documented.",
      actualResult: "The link was already expired after 10 minutes.",
      severity: "medium",
      evidenceUrl: "https://example.com/evidence/password-reset.png",
      assigneeDev: "Sam Developer",
      environment: "production",
      reproducibility: "sometimes",
      buildVersion: "v2.4.0",
      deviceInfo: "Firefox 133 on macOS",
      checklist: [
        item(18, "Reset link works right after requesting it", true, 0),
        item(19, "Reset link still works after 30 minutes", false, 1),
        item(20, "Expired link shows a clear message", false, 2),
      ],
      createdAt: created(4),
      updatedAt: created(0),
    },
    {
      id: 6,
      title: "Admin export generates an empty CSV for large date ranges",
      taskType: "bug",
      testType: "api",
      systemId: 3,
      priority: "medium",
      status: "in_review",
      description:
        "Exporting more than 90 days of orders returns a CSV with only the header row, even though the screen shows records.",
      externalLink: "https://example.com/issues/csv-export",
      dueDate: dateDaysFrom(now, 3),
      stepsToReproduce:
        "1. Open Admin Panel > Orders.\n2. Filter the last 120 days.\n3. Click Export CSV.\n4. Open the downloaded file.",
      expectedResult: "The CSV contains every order in the selected range.",
      actualResult: "The CSV contains only the header row.",
      severity: "medium",
      evidenceUrl: "https://example.com/evidence/csv-export.png",
      assigneeDev: "Sam Developer",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(21, "Export 30, 90 and 120 day ranges", true, 0),
        item(22, "Compare row count with the API response", false, 1, "ai"),
      ],
      createdAt: created(5),
      updatedAt: created(1),
    },
    {
      id: 7,
      title: "Validate login with an expired session token",
      taskType: "feature",
      testType: "api",
      systemId: 3,
      priority: "low",
      status: "done",
      description:
        "API checks for expired and malformed tokens: every protected route must answer 401 with a consistent error body.",
      externalLink: "",
      dueDate: dateDaysFrom(now, -2),
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      severity: null,
      evidenceUrl: "",
      assigneeDev: "",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(23, "Expired token returns 401", true, 0),
        item(24, "Malformed token returns 401", true, 1),
        item(25, "Valid token still works", true, 2),
      ],
      createdAt: created(7),
      updatedAt: created(2),
    },
    {
      id: 8,
      title: "Release checklist for version 1.4.0",
      taskType: "release",
      testType: "exploratory",
      systemId: 2,
      priority: "medium",
      status: "done",
      description:
        "Exploratory session around the 1.4.0 changes plus the standard release checklist before publishing the build.",
      externalLink: "",
      dueDate: dateDaysFrom(now, -1),
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
      severity: null,
      evidenceUrl: "",
      assigneeDev: "",
      environment: null,
      reproducibility: null,
      buildVersion: "",
      deviceInfo: "",
      checklist: [
        item(26, "Changelog matches what was built", true, 0),
        item(27, "Exploratory session on the changed screens", true, 1),
        item(28, "Rollback plan confirmed with the team", true, 2),
      ],
      createdAt: created(8),
      updatedAt: created(1),
    },
  ];

  return { systems, tasks };
}
