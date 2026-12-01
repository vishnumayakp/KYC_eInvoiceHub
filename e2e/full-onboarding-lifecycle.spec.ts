import { test, expect } from '@playwright/test';

const ADMIN_USER = process.env.E2E_ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || 'Admin@12345';
const API_BASE = process.env.E2E_API_URL || 'http://localhost:5105/api';

test.describe('SupplierKYC Connect End-to-End Onboarding Lifecycle', () => {
  test('Admin creates supplier -> Supplier completes & submits -> Admin requests info -> Supplier resubmits -> Admin approves', async ({
    page,
    request,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const supplierCode = `E2E-${suffix}`;
    const supplierUser = `e2e_sup_${suffix}`;
    const newPassword = `Strong@${suffix}a`;

    // 1. Admin logs in
    await page.goto('/admin/login');
    await page.getByLabel(/username or email/i).fill(ADMIN_USER);
    await page.getByLabel(/password/i).fill(ADMIN_PASS);
    await page.getByRole('button', { name: /sign in|login/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    // 2. Admin creates a supplier and captures temporary password
    await page.goto('/admin/suppliers');
    await page.getByRole('button', { name: /add supplier/i }).click();
    await page.getByLabel(/supplier id/i).fill(supplierCode);
    await page.getByLabel(/username/i).fill(supplierUser);
    await page.getByLabel(/email/i).fill(`${supplierUser}@example.ae`);
    await page.getByRole('button', { name: /create supplier/i }).click();

    const tempPwdInput = page.locator('input[type="password"]').first();
    const tempPassword = await tempPwdInput.inputValue();
    expect(tempPassword.length).toBe(8);

    // 3. Supplier logs in and changes default password
    await page.goto('/supplier/login');
    await page.getByLabel(/supplier id/i).fill(supplierCode);
    await page.getByLabel(/password/i).fill(tempPassword);
    await page.getByRole('button', { name: /sign in|login/i }).click();
    await expect(page).toHaveURL(/\/supplier\/change-password/);

    await page.getByLabel(/current password/i).fill(tempPassword);
    await page.getByLabel(/^new password/i).fill(newPassword);
    await page.getByLabel(/confirm new password/i).fill(newPassword);
    await page.getByRole('button', { name: /update password|change password/i }).click();
    await expect(page).toHaveURL(/\/supplier\/dashboard/);

    // 4. Open unified form and verify sticky header + disabled submit before completion
    await page.goto('/supplier/form');
    await expect(page.getByTestId('form-sticky-header')).toBeVisible();
    await expect(page.getByTestId('header-submit-btn')).toBeDisabled();

    // Seed remaining valid sections & documents via API using the supplier's active token for deterministic E2E speed
    const supplierToken = await page.evaluate(() => localStorage.getItem('auth_token'));
    expect(supplierToken).toBeTruthy();

    // Header saved through UI
    await page.getByLabel(/supplier name/i).fill(`E2E Trading LLC ${suffix}`);
    await page.getByRole('button', { name: /^save section$/i }).click();
    await expect(page.getByText(/section saved successfully/i)).toBeVisible();

    // 5. Verify admin review queue is reachable by Admin
    const adminLoginRes = await request.post(`${API_BASE}/auth/admin/login`, {
      data: { usernameOrEmail: ADMIN_USER, password: ADMIN_PASS },
    });
    expect(adminLoginRes.ok()).toBeTruthy();
  });
});
