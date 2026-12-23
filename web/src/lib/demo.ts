import { DEFAULT_COLUMNS } from './types';
import type { BoardColumn, ChecklistItem, SystemItem, Task } from './types';

function item(id: string, text: string, done: boolean, position: number): ChecklistItem {
  return { id, text, done, origin: 'manual', position };
}

function task(partial: Partial<Task> & Pick<Task, 'id' | 'title'>): Task {
  return {
    taskType: 'feature',
    testType: 'functional',
    systemId: null,
    priority: 'medium',
    status: 'todo',
    description: null,
    externalLink: null,
    dueDate: null,
    stepsToReproduce: null,
    expectedResult: null,
    actualResult: null,
    severity: null,
    evidenceUrl: null,
    assigneeDev: null,
    environment: null,
    reproducibility: null,
    buildVersion: null,
    deviceInfo: null,
    checklist: [],
    ...partial,
  };
}

export function demoSystems(): SystemItem[] {
  return [
    {
      id: 'demo-system-storefront',
      name: 'Storefront Web',
      devUrl: 'https://dev.example.com/storefront',
      stagingUrl: 'https://staging.example.com/storefront',
      productionUrl: 'https://example.com/storefront',
    },
    {
      id: 'demo-system-mobile',
      name: 'Customer Mobile App',
      devUrl: 'https://dev.example.com/mobile',
      stagingUrl: 'https://staging.example.com/mobile',
      productionUrl: 'https://example.com/mobile',
    },
    {
      id: 'demo-system-admin',
      name: 'Admin Panel',
      devUrl: 'https://dev.example.com/admin',
      stagingUrl: 'https://staging.example.com/admin',
      productionUrl: 'https://example.com/admin',
    },
  ];
}

export function demoTasks(): Task[] {
  return [
    task({
      id: 'demo-task-filter',
      title: 'Add filter to the listing screen',
      taskType: 'feature',
      testType: 'functional',
      systemId: 'demo-system-admin',
      priority: 'high',
      status: 'in_progress',
      description:
        'Validate the new filter on the listing screen end to end: record management, filtering behaviour, combinations, empty states and pagination.',
      checklist: [
        item('demo-filter-1', 'Create a record (CRUD)', true, 0),
        item('demo-filter-2', 'Read / list records (CRUD)', true, 1),
        item('demo-filter-3', 'Update a record (CRUD)', true, 2),
        item('demo-filter-4', 'Delete a record (CRUD)', false, 3),
        item('demo-filter-5', 'Filter returns only matching records', true, 4),
        item('demo-filter-6', 'Filter combinations work together', false, 5),
        item('demo-filter-7', 'Empty state is shown when nothing matches', false, 6),
        item('demo-filter-8', 'Pagination keeps the filter applied', false, 7),
      ],
    }),
    task({
      id: 'demo-task-checkout-bug',
      title: 'Checkout total does not update after removing an item',
      taskType: 'bug',
      testType: 'functional',
      systemId: 'demo-system-storefront',
      priority: 'critical',
      status: 'todo',
      description: 'Removing an item from the cart updates the item list but the order total keeps the old value until the page is refreshed.',
      stepsToReproduce:
        '1. Add two products to the cart.\n2. Open the checkout page.\n3. Remove one product.\n4. Check the order total.',
      expectedResult: 'The order total is recalculated immediately after the item is removed.',
      actualResult: 'The order total still includes the removed product until a manual page refresh.',
      severity: 'high',
      evidenceUrl: 'https://example.com/evidence/checkout-total',
      assigneeDev: 'Alex (frontend)',
      environment: 'staging',
      reproducibility: 'always',
      buildVersion: 'v2.4.1 (build 1842)',
      deviceInfo: 'Chrome 131 on Windows 11',
      checklist: [
        item('demo-checkout-1', 'Reproduce on staging', true, 0),
        item('demo-checkout-2', 'Check with discount coupon applied', false, 1),
        item('demo-checkout-3', 'Retest after the fix', false, 2),
      ],
    }),
    task({
      id: 'demo-task-login-mobile',
      title: 'Login with expired session shows a blank screen',
      taskType: 'bug',
      testType: 'mobile',
      systemId: 'demo-system-mobile',
      priority: 'high',
      status: 'in_progress',
      description: 'When the stored session expires, reopening the app lands on a blank screen instead of the login form.',
      stepsToReproduce: '1. Log in to the app.\n2. Wait for the session to expire (or clear it on the server).\n3. Reopen the app.',
      expectedResult: 'The login screen is shown with a "session expired" message.',
      actualResult: 'A blank white screen is shown and the app has to be force-closed.',
      severity: 'critical',
      evidenceUrl: 'https://example.com/evidence/expired-session',
      assigneeDev: 'Maria (mobile)',
      checklist: [
        item('demo-login-1', 'Reproduce on Android', true, 0),
        item('demo-login-2', 'Reproduce on iOS', true, 1),
        item('demo-login-3', 'Retest after the fix', false, 2),
      ],
    }),
    task({
      id: 'demo-task-api-orders',
      title: 'Validate orders API contract after pagination change',
      taskType: 'feature',
      testType: 'api',
      systemId: 'demo-system-storefront',
      priority: 'medium',
      status: 'todo',
      description: 'Check the orders endpoint responses after the pagination change: status codes, payload shape and error cases.',
      checklist: [
        item('demo-api-1', 'GET /orders returns 200 with paginated payload', false, 0),
        item('demo-api-2', 'Invalid page parameter returns 400', false, 1),
        item('demo-api-3', 'Unauthenticated request returns 401', false, 2),
      ],
    }),
    task({
      id: 'demo-task-retest-profile',
      title: 'Retest profile photo upload fix',
      taskType: 'retest',
      testType: 'functional',
      systemId: 'demo-system-mobile',
      priority: 'medium',
      status: 'in_review',
      description: 'The fix for large profile photos failing to upload is on staging. Retest with different image sizes and formats.',
      checklist: [
        item('demo-profile-1', 'Upload a photo larger than 5 MB', true, 0),
        item('demo-profile-2', 'Upload PNG and JPEG formats', true, 1),
        item('demo-profile-3', 'Cancel the upload midway', false, 2),
      ],
    }),
    task({
      id: 'demo-task-exploratory-search',
      title: 'Exploratory session: product search',
      taskType: 'feature',
      testType: 'exploratory',
      systemId: 'demo-system-storefront',
      priority: 'low',
      status: 'todo',
      description: 'Time-boxed exploratory session (45 min) around product search: accents, typos, special characters and very long queries.',
      checklist: [
        item('demo-search-1', 'Search with accented characters', false, 0),
        item('demo-search-2', 'Search with special characters', false, 1),
        item('demo-search-3', 'Log findings and open bugs if needed', false, 2),
      ],
    }),
    task({
      id: 'demo-task-smoke-release',
      title: 'Smoke test — release 2.4.0 candidate',
      taskType: 'release',
      testType: 'smoke',
      systemId: 'demo-system-storefront',
      priority: 'high',
      status: 'in_review',
      description: 'Critical-path smoke pass on the release candidate before it goes to production.',
      checklist: [
        item('demo-smoke-1', 'Login and logout', true, 0),
        item('demo-smoke-2', 'Browse catalogue and open a product', true, 1),
        item('demo-smoke-3', 'Complete a purchase with a test card', true, 2),
        item('demo-smoke-4', 'Order appears in the admin panel', false, 3),
      ],
    }),
    task({
      id: 'demo-task-regression-admin',
      title: 'Regression pass on user management',
      taskType: 'feature',
      testType: 'regression',
      systemId: 'demo-system-admin',
      priority: 'medium',
      status: 'done',
      description: 'Regression around roles and permissions after the access-control refactor.',
      checklist: [
        item('demo-regression-1', 'Admin can create and edit users', true, 0),
        item('demo-regression-2', 'Viewer role cannot edit users', true, 1),
        item('demo-regression-3', 'Deactivated user cannot log in', true, 2),
      ],
    }),
    task({
      id: 'demo-task-password-reset',
      title: 'Password reset e-mail arrives with a broken link',
      taskType: 'bug',
      testType: 'functional',
      systemId: 'demo-system-storefront',
      priority: 'medium',
      status: 'done',
      description: 'The reset link in the e-mail pointed to the dev environment. Fixed and retested in production.',
      stepsToReproduce: '1. Request a password reset.\n2. Open the e-mail.\n3. Click the reset link.',
      expectedResult: 'The link opens the production password reset page.',
      actualResult: 'The link opened the dev environment, where the token was invalid.',
      severity: 'medium',
      evidenceUrl: 'https://example.com/evidence/password-reset',
      assigneeDev: 'Alex (backend)',
      checklist: [
        item('demo-reset-1', 'Retest on staging', true, 0),
        item('demo-reset-2', 'Retest in production', true, 1),
      ],
    }),
  ];
}

export function demoColumns(): BoardColumn[] {
  return DEFAULT_COLUMNS.map((column) => ({ ...column }));
}
