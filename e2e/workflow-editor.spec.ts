import { test, expect, Page } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * The app renders inside a Shadow DOM (<workflow-editor>).
 * Playwright's `>>` pierce selector traverses shadow roots automatically.
 */
const pierce = (selector: string) => `workflow-editor >> ${selector}`;

async function clickToolbarButton(page: Page, label: string) {
  await page.locator(pierce(`button`)).filter({ hasText: label }).first().click();
}

// ─── Setup ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Wait until the shadow root is attached and the app shell is rendered
  await page.waitForSelector('workflow-editor');
  await page.locator(pierce('header')).waitFor({ state: 'visible' });
});

// ─── Basic rendering ──────────────────────────────────────────────────────────

test('renders the editor header', async ({ page }) => {
  const header = page.locator(pierce('header'));
  await expect(header).toBeVisible();
  await expect(header).toContainText('Workflow Editor');
});

test('renders the toolbar with Basic Nodes section', async ({ page }) => {
  const toolbar = page.locator(pierce('aside')).first();
  await expect(toolbar).toBeVisible();
  await expect(toolbar).toContainText('Basic Nodes');
  await expect(toolbar).toContainText('Insurance Tasks');
});

test('renders the SVG canvas', async ({ page }) => {
  const canvas = page.locator(pierce('svg'));
  await expect(canvas.first()).toBeVisible();
});

// ─── Adding nodes ─────────────────────────────────────────────────────────────

test('clicking Start adds a Start node on the canvas', async ({ page }) => {
  await clickToolbarButton(page, 'Start');
  // After adding a node, an SVG group for that node should exist
  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(1);
});

test('clicking Task adds a Task node', async ({ page }) => {
  await clickToolbarButton(page, 'Task');
  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(1);
});

test('adding multiple nodes accumulates them on canvas', async ({ page }) => {
  await clickToolbarButton(page, 'Start');
  await clickToolbarButton(page, 'Task');
  await clickToolbarButton(page, 'End');
  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(3);
});

test('clicking an insurance task button adds a node', async ({ page }) => {
  await clickToolbarButton(page, 'Process Claim');
  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(1);
});

// ─── Properties panel ─────────────────────────────────────────────────────────

test('clicking a node opens the properties panel', async ({ page }) => {
  await clickToolbarButton(page, 'Task');
  const nodeGroup = page.locator(pierce('svg g[data-node-id]')).first();
  await nodeGroup.click();
  // Properties panel should become visible with label/task name fields
  const panel = page.locator(pierce('aside')).nth(1); // second aside = PropertiesPanel
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Label');
});

// ─── Toolbar node count ───────────────────────────────────────────────────────

test('toolbar contains buttons for all 11 node types', async ({ page }) => {
  const nodeTypeLabels = [
    'Start', 'Task', 'End',
    'Create Account', 'Create Policy', 'Create Document',
    'Send Email', 'Process Claim', 'Verify Coverage',
    'Send Notification', 'Calculate Premium',
  ];

  const toolbar = page.locator(pierce('aside')).first();
  for (const label of nodeTypeLabels) {
    // Use getByText with exact:true to match the label span inside each button
    // (avoids false matches like 'End' in 'Send Email' via case-insensitive substring)
    await expect(
      toolbar.getByText(label, { exact: true }),
      `Toolbar should have "${label}" button`,
    ).toBeVisible();
  }
});

// ─── Top bar actions ──────────────────────────────────────────────────────────

test('Export JSON button is present in the header', async ({ page }) => {
  const exportBtn = page.locator(pierce('header button')).filter({ hasText: 'Export JSON' });
  await expect(exportBtn).toBeVisible();
});

test('Import JSON button is present in the header', async ({ page }) => {
  const importBtn = page.locator(pierce('header button')).filter({ hasText: 'Import JSON' });
  await expect(importBtn).toBeVisible();
});

test('Export JSON triggers a download', async ({ page }) => {
  // Add a node so the workflow is non-empty
  await clickToolbarButton(page, 'Start');

  // Listen for the download event
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(pierce('header button')).filter({ hasText: 'Export JSON' }).click(),
  ]);

  expect(download.suggestedFilename()).toBe('workflow.json');
});

test('Clear button removes all nodes after confirmation', async ({ page }) => {
  await clickToolbarButton(page, 'Start');
  await clickToolbarButton(page, 'Task');

  // Confirm the dialog that appears
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator(pierce('header button')).filter({ hasText: 'Clear' }).click();

  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(0);
});

// ─── AI Chat toggle ───────────────────────────────────────────────────────────

test('AI Chat button toggles the chat panel', async ({ page }) => {
  const chatToggle = page.locator(pierce('header button')).filter({ hasText: /AI Chat/ });

  // Chat panel should not be visible initially
  const chatPanel = page.locator(pierce('[data-testid="chat-panel"]'));
  await expect(chatPanel).toHaveCount(0);

  await chatToggle.click();
  await expect(page.locator(pierce('[data-testid="chat-panel"]'))).toBeVisible();

  await chatToggle.click();
  await expect(page.locator(pierce('[data-testid="chat-panel"]'))).toHaveCount(0);
});

// ─── Import JSON ──────────────────────────────────────────────────────────────

test('Import JSON loads workflow from file', async ({ page }) => {
  const workflowJson = JSON.stringify({
    nodes: [
      { id: 'node-e2e-1', type: 'start', x: 100, y: 200, width: 60, height: 60, label: 'Start' },
      { id: 'node-e2e-2', type: 'task', x: 300, y: 200, width: 160, height: 60, label: 'E2E Task' },
    ],
    connections: [
      { id: 'conn-e2e-1', sourceId: 'node-e2e-1', targetId: 'node-e2e-2' },
    ],
  });

  // Set up file chooser handler before clicking import
  const [fileChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator(pierce('header button')).filter({ hasText: 'Import JSON' }).click(),
  ]);

  await fileChooser.setFiles({
    name: 'test-workflow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(workflowJson),
  });

  // Should now show 2 nodes
  const nodeGroups = page.locator(pierce('svg g[data-node-id]'));
  await expect(nodeGroups).toHaveCount(2);
});
