# End-to-End Tests (Playwright)

## Prerequisites
1. Install Playwright as a dev dependency (once):
   ```bash
   npm install -D @playwright/test
   npx playwright install chromium
   ```
2. Start the backend API against a **dedicated test database** (never production):
   ```bash
   cd ../KYC-eInvoiceHub_API/KYC_eInvoiceHub.API
   set ConnectionStrings__DefaultConnection=Server=(localdb)\mssqllocaldb;Database=KYC_eInvoiceHub_E2E;Trusted_Connection=True;TrustServerCertificate=True;
   dotnet ef database update --project ../KYC_eInvoiceHub.DataAccess --startup-project .
   dotnet run --launch-profile http
   ```
3. Start the frontend dev server:
   ```bash
   cd ../KYC-eInvoiceHub
   npm run dev
   ```

## Running the E2E Suite
```bash
npx playwright test
```

Optional environment variables:
- `E2E_BASE_URL` (default `http://localhost:5173`)
- `E2E_API_URL` (default `http://localhost:5105/api`)
- `E2E_ADMIN_USER` / `E2E_ADMIN_PASS`
