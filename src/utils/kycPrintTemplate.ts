import { PRINT_TEMPLATE_TOKENS } from '../theme/tokens';
import type {
  AdminDeclarationData,
  AdminDocumentMetadata,
  DossierHeaderData,
  DossierRepresentative,
  DossierSectionA1,
  DossierSectionA2,
  DossierSectionA3,
  DossierSectionB,
  DossierSectionC,
  DossierSectionD,
  DossierSectionE,
  DossierSectionF,
  FullDossierResponse,
  SectionIData,
} from '../types/adminReview';
import { supplierSectionService } from '../services/supplierSectionService';
import { adminVerificationService } from '../services/adminVerificationService';

export interface KycPrintData {
  supplierCode: string;
  supplierName: string;
  submissionReference?: string | null;
  submittedAt?: string | null;
  includeSectionI: boolean;
  header: DossierHeaderData | null;
  sectionA1: DossierSectionA1 | null;
  sectionA2: DossierSectionA2 | null;
  sectionA3: DossierSectionA3 | null;
  sectionB: DossierSectionB | null;
  sectionC: DossierSectionC | null;
  sectionD: DossierSectionD | null;
  sectionE: DossierSectionE | null;
  sectionF: DossierSectionF | null;
  documents: Array<{
    documentTypeCode: string;
    title: string;
    requirementStatus: string;
    uploaded: boolean;
    fileName?: string | null;
    uploadStatus?: string | null;
  }>;
  declaration: AdminDeclarationData | null;
  sectionI?: SectionIData | null;
  signatureDataUrl?: string | null;
  companyStampDataUrl?: string | null;
  companyStampIsPdf?: boolean;
}

const SECTION_G_OFFICIAL_CHECKLIST: ReadonlyArray<{
  code: string;
  title: string;
  requirement: string;
}> = [
  { code: 'TRADE_LICENCE', title: 'Valid Trade / Commercial Licence', requirement: 'Required' },
  {
    code: 'CERTIFICATE_OF_INCORPORATION',
    title: 'Certificate of Incorporation / constitutional evidence, where applicable',
    requirement: 'Conditional - provide only where applicable',
  },
  {
    code: 'VAT_REGISTRATION_CERTIFICATE',
    title: 'VAT Registration Certificate, if VAT registered',
    requirement: 'Conditional - provide only where applicable',
  },
  {
    code: 'CORPORATE_TAX_REGISTRATION',
    title: 'Corporate Tax Registration / TIN evidence',
    requirement: 'Conditional - provide only where applicable',
  },
  {
    code: 'REPRESENTATIVE_ID',
    title: 'Authorised Representative Emirates ID or passport copy',
    requirement: 'Conditional - provide only where applicable',
  },
  { code: 'PROOF_OF_AUTHORITY', title: 'Proof of authority of representative', requirement: 'Required' },
  {
    code: 'BUSINESS_ADDRESS_EVIDENCE',
    title: 'Evidence of business address / place of business',
    requirement: 'Required',
  },
  { code: 'BANK_ACCOUNT_EVIDENCE', title: 'Bank account evidence', requirement: 'Required' },
  {
    code: 'UAE_BANK_CONFIRMATION',
    title: 'Authorised UAE bank confirmation, where enhanced verification applies',
    requirement: 'Conditional - provide only where applicable',
  },
  {
    code: 'PRODUCT_CATALOGUE',
    title: 'Product / service catalogue or business profile, where available',
    requirement: 'Conditional - provide only where applicable',
  },
  {
    code: 'OTHER_SUPPORTING_DOCUMENTS',
    title: 'Other supporting documents requested by recipient',
    requirement: 'Conditional - provide only where applicable',
  },
];

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toISOString().slice(0, 10);
}

function val(v: string | number | null | undefined): string {
  if (v === null || v === undefined || String(v).trim() === '') {
    return '<span class="blank-line">&nbsp;</span>';
  }
  return `<span class="filled-value">${escapeHtml(v)}</span>`;
}

const CHECKED_BOX = '\u2611';
const UNCHECKED_BOX = '\u2610';

function yesNo(v: boolean | null | undefined): string {
  const yes = v === true ? CHECKED_BOX : UNCHECKED_BOX;
  const no = v === false ? CHECKED_BOX : UNCHECKED_BOX;
  return `<span class="cb-group"><span class="cb">${yes} Yes</span><span class="cb">${no} No</span></span>`;
}

function triState(v: string | null | undefined): string {
  const norm = (v ?? '').toLowerCase();
  const yes = norm === 'yes' ? CHECKED_BOX : UNCHECKED_BOX;
  const no = norm === 'no' ? CHECKED_BOX : UNCHECKED_BOX;
  const na = norm === 'na' || norm === 'n/a' || norm === 'not applicable' ? CHECKED_BOX : UNCHECKED_BOX;
  return `<span class="cb-group"><span class="cb">${yes} Yes</span><span class="cb">${no} No</span><span class="cb">${na} N/A</span></span>`;
}

function enhancedOptions(v: string | null | undefined): string {
  const norm = (v ?? '').toLowerCase().replace(/[\s_-]/g, '');
  const isYes = norm === 'yes';
  const isNo = norm === 'no';
  const isNa = norm === 'notapplicable' || norm === 'na';
  const isTba = norm === 'tobeassessedbyrecipient' || norm === 'tobeassessed';
  return `<span class="cb-group">
    <span class="cb">${isYes ? CHECKED_BOX : UNCHECKED_BOX} Yes</span>
    <span class="cb">${isNo ? CHECKED_BOX : UNCHECKED_BOX} No</span>
    <span class="cb">${isNa ? CHECKED_BOX : UNCHECKED_BOX} Not Applicable</span>
    <span class="cb">${isTba ? CHECKED_BOX : UNCHECKED_BOX} To Be Assessed by Recipient</span>
  </span>`;
}

function findRep(reps: DossierRepresentative[] | undefined, matcher: RegExp): DossierRepresentative | undefined {
  return reps?.find((r) => matcher.test(r.roleType));
}

function row(label: string, responseHtml: string): string {
  return `<tr><td class="col-label">${label}</td><td class="col-value">${responseHtml}</td></tr>`;
}

function riskRow(question: string, answer: boolean | null | undefined, details: string | null | undefined): string {
  const detailsHtml = details && details.trim() !== ''
    ? `<div class="details-line"><strong>Details:</strong> ${escapeHtml(details)}</div>`
    : `<div class="details-line"><strong>Details:</strong> <span class="blank-line">&nbsp;</span></div>`;
  return `<tr>
    <td class="col-label">${escapeHtml(question)}</td>
    <td class="col-value">${yesNo(answer)}${detailsHtml}</td>
  </tr>`;
}

function repRows(
  roleLabel: string,
  rep: DossierRepresentative | undefined,
  emailOnly = false,
): string {
  if (emailOnly) {
    return `<tr>
      <td class="col-label">${roleLabel}</td>
      <td class="col-value"><strong>EMAIL:</strong> ${escapeHtml(rep?.email ?? '')}</td>
    </tr>`;
  }
  return `
    <tr>
      <td class="col-label" rowspan="3">${roleLabel}</td>
      <td class="col-value"><strong>NAME:</strong> ${escapeHtml(rep?.name ?? '')}</td>
    </tr>
    <tr>
      <td class="col-value"><strong>EMAIL:</strong> ${escapeHtml(rep?.email ?? '')}</td>
    </tr>
    <tr>
      <td class="col-value"><strong>PHONE:</strong> ${escapeHtml(rep?.phone ?? '')}</td>
    </tr>`;
}

/**
 * Generates a self-contained HTML document styled identically to the official
 * 7-page SAFARI HYPERMARKET LLC Supplier KYC & UAE e-Invoicing Data Collection Template.
 */
export function buildOfficialKycHtml(data: KycPrintData, showToolbar = false): string {
  const t = PRINT_TEMPLATE_TOKENS;
  const h = data.header;
  const a1 = data.sectionA1;
  const a2 = data.sectionA2;
  const a3 = data.sectionA3;
  const reps = data.sectionB?.representatives ?? [];
  const c = data.sectionC;
  const d = data.sectionD;
  const e = data.sectionE;
  const f = data.sectionF;
  const decl = data.declaration;
  const secI = data.includeSectionI ? data.sectionI : null;

  const ceoRep = findRep(reps, /ceo|head|authorized/i);
  const salesMgrRep = findRep(reps, /sales\s*manager|salesmanager/i);
  const salesSupRep = findRep(reps, /sales\s*supervisor|salessupervisor/i);
  const salesManRep = findRep(reps, /sales\s*man|salesman/i);
  const poRep = findRep(reps, /po|purchase/i);
  const accountsRep = findRep(reps, /account/i);

  const docRowsHtml = SECTION_G_OFFICIAL_CHECKLIST.map((item) => {
    const matched = data.documents.find(
      (doc) =>
        doc.documentTypeCode.toUpperCase() === item.code.toUpperCase() ||
        doc.title.toLowerCase() === item.title.toLowerCase(),
    );
    const isUploaded = Boolean(matched?.uploaded);
    const statusSuffix = isUploaded
      ? ` — <strong>Attached</strong>${matched?.fileName ? ` (${escapeHtml(matched.fileName)})` : ''}`
      : '';
    return `<tr>
      <td class="col-label"><span class="cb">${isUploaded ? CHECKED_BOX : UNCHECKED_BOX} ${escapeHtml(item.title)}</span></td>
      <td class="col-value">${escapeHtml(matched?.requirementStatus || item.requirement)}${statusSuffix}</td>
    </tr>`;
  }).join('');

  const signatureHtml = data.signatureDataUrl
    ? `<img src="${data.signatureDataUrl}" alt="Authorised Signatory Signature" class="sig-image" />`
    : decl?.hasSignature
      ? '<span class="filled-value">[Signature on file]</span>'
      : '<span class="blank-line">&nbsp;</span>';

  const stampHtml = data.companyStampDataUrl
    ? data.companyStampIsPdf
      ? '<span class="filled-value">[Company Stamp PDF attached on file]</span>'
      : `<img src="${data.companyStampDataUrl}" alt="Company Stamp" class="stamp-image" />`
    : decl?.hasCompanyStamp
      ? '<span class="filled-value">[Company Stamp on file]</span>'
      : '<span class="blank-line">&nbsp;</span>';

  const sectionIHtml = data.includeSectionI
    ? `
      <div class="section-banner page-break-before">SECTION I - INTERNAL USE BY RECIPIENT</div>
      <div class="internal-only-label">FOR INTERNAL USE ONLY</div>
      <table class="kyc-table">
        <thead>
          <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
        </thead>
        <tbody>
          ${row('Supplier Category', val(secI?.supplierCategory))}
          ${row('Standard Verification Completed', yesNo(secI?.standardVerificationCompleted))}
          ${row('Enhanced Verification Required', yesNo(secI?.enhancedVerificationRequired))}
          ${row('Trade Licence Verified', yesNo(secI?.tradeLicenceVerified))}
          ${row('TRN Verified', triState(secI?.trnVerified))}
          ${row('Address Verified', yesNo(secI?.addressVerified))}
          ${row('Authorised Representative Verified', yesNo(secI?.authorisedRepresentativeVerified))}
          ${row('Bank Details Verified', yesNo(secI?.bankDetailsVerified))}
          ${row('Supporting Documents Complete', yesNo(secI?.supportingDocumentsComplete))}
          ${row('Public Source Review Completed, where applicable', triState(secI?.publicSourceReviewCompleted))}
          ${row('Supplier Approved', yesNo(secI?.supplierApproved))}
          ${row(
            'Additional Information Required',
            `${yesNo(secI?.additionalInformationRequired)}<div class="details-line"><strong>Details:</strong> ${
              secI?.additionalInformationDetails ? escapeHtml(secI.additionalInformationDetails) : '<span class="blank-line">&nbsp;</span>'
            }</div>`,
          )}
          ${row('Referred for Tax / Compliance Review', yesNo(secI?.referredForTaxComplianceReview))}
        </tbody>
      </table>

      <div class="subsection-title">Internal Review &amp; Approval</div>
      <table class="kyc-table">
        <thead>
          <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
        </thead>
        <tbody>
          ${row('Prepared By', val(secI?.preparedBy))}
          ${row('Reviewed By', val(secI?.reviewedBy))}
          ${row('Approved By', val(secI?.approvedBy))}
          ${row('Date', val(formatDate(secI?.date)))}
          ${row('Next Review Date', val(formatDate(secI?.nextReviewDate)))}
        </tbody>
      </table>
    `
    : '';

  const toolbarHtml = showToolbar
    ? `<div class="download-toolbar no-print">
        <span><strong>Safari Hypermarket LLC</strong> &mdash; Supplier KYC &amp; UAE e-Invoicing Form (${escapeHtml(data.supplierCode)})</span>
        <button type="button" onclick="window.print()">Print / Save as PDF</button>
      </div>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Safari Hypermarket LLC - Supplier KYC (${escapeHtml(data.supplierCode)})</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 12mm 14mm 12mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: ${t.paper};
      color: ${t.text};
      font-family: Arial, "Segoe UI", Helvetica, sans-serif;
      font-size: 9.5pt;
      line-height: 1.38;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .download-toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 20px;
      background: ${t.toolbarBg};
      border-bottom: 1px solid ${t.border};
      font-size: 10pt;
    }
    .download-toolbar button {
      background: ${t.tableHeader};
      color: ${t.white};
      border: none;
      border-radius: 6px;
      padding: 8px 16px;
      font-weight: 700;
      cursor: pointer;
    }
    .page-shell {
      width: 100%;
      max-width: 196mm;
      margin: 0 auto;
      padding: 6mm 4mm 10mm 4mm;
    }
    .outer-frame {
      width: 100%;
      border-collapse: collapse;
    }
    .outer-frame > thead td {
      padding-bottom: 4mm;
    }
    .brand-header {
      text-align: right;
      color: ${t.brandCoral};
      font-size: 15pt;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .doc-title {
      text-align: center;
      color: ${t.navyBanner};
      font-size: 15.5pt;
      font-weight: 800;
      line-height: 1.3;
      margin: 2mm 0 2mm 0;
    }
    .doc-subtitle {
      text-align: center;
      color: ${t.muted};
      font-size: 9pt;
      margin-bottom: 2.5mm;
    }
    .doc-guide {
      font-style: italic;
      color: ${t.muted};
      font-size: 8.5pt;
      margin: 0 0 3.5mm 0;
    }
    .section-banner {
      background: ${t.navyBanner};
      color: ${t.white};
      font-weight: 800;
      font-size: 10.5pt;
      padding: 5px 10px;
      margin: 12px 0 6px 0;
      letter-spacing: 0.2px;
      page-break-after: avoid;
      break-after: avoid;
    }
    .subsection-title {
      color: ${t.subsectionText};
      font-weight: 700;
      font-size: 10pt;
      margin: 8px 0 4px 0;
      page-break-after: avoid;
      break-after: avoid;
    }
    .internal-only-label {
      text-align: center;
      color: ${t.internalAlert};
      font-weight: 800;
      font-size: 10pt;
      margin: 4px 0 6px 0;
      letter-spacing: 0.4px;
    }
    .kyc-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
      table-layout: fixed;
    }
    .kyc-table thead {
      display: table-header-group;
    }
    .kyc-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .kyc-table th {
      background: ${t.tableHeader};
      color: ${t.white};
      font-weight: 700;
      text-align: left;
      padding: 5px 8px;
      border: 1px solid ${t.border};
      font-size: 9pt;
    }
    .kyc-table td {
      border: 1px solid ${t.border};
      padding: 5px 8px;
      vertical-align: top;
      word-wrap: break-word;
    }
    .col-label {
      width: 44%;
      font-weight: 700;
      color: ${t.text};
    }
    .col-value {
      width: 56%;
      color: ${t.text};
    }
    .filled-value {
      font-weight: 400;
      color: ${t.text};
    }
    .blank-line {
      display: inline-block;
      width: 100%;
      border-bottom: 1px solid ${t.lineRule};
      min-height: 11px;
    }
    .cb-group {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .cb {
      white-space: nowrap;
      font-weight: 400;
    }
    .details-line {
      margin-top: 4px;
      font-size: 8.8pt;
    }
    .footnote {
      font-style: italic;
      color: ${t.muted};
      font-size: 8.3pt;
      margin: 2px 0 8px 0;
    }
    .decl-para {
      margin: 4px 0 6px 0;
      font-size: 9.2pt;
    }
    .sig-image {
      max-height: 60px;
      max-width: 220px;
      object-fit: contain;
      display: block;
    }
    .stamp-image {
      max-height: 80px;
      max-width: 180px;
      object-fit: contain;
      display: block;
    }
    .page-break-before {
      page-break-before: always;
      break-before: page;
    }
    @media print {
      .no-print { display: none !important; }
      .page-shell { padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  ${toolbarHtml}
  <div class="page-shell">
    <table class="outer-frame">
      <thead>
        <tr>
          <td>
            <div class="brand-header">SAFARI HYPERMARKET LLC</div>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <div class="doc-title">
              SUPPLIER KYC &amp; UAE e-INVOICING<br />
              DATA COLLECTION TEMPLATE
            </div>
            <div class="doc-subtitle">
              Supplier Verification | VAT Compliance Support | e-Invoicing Readiness | Onboarding &amp; Periodic Review
            </div>
            <p class="doc-guide">
              Completion guide: Fields marked [MANDATORY] should be completed. Fields marked [CONDITIONAL] should be completed only where applicable. Please attach the documents listed in Section G.
            </p>

            <!-- HEADER TABLE -->
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('Supplier name', val(h?.supplierName || data.supplierName))}
                ${row('Date submitted', val(formatDate(h?.dateSubmitted || data.submittedAt)))}
                ${row('Recipient / customer', val(h?.recipientCustomer || 'Safari Hypermarket LLC'))}
                ${row('Supplier reference / vendor code (if known)', val(h?.supplierReferenceCode || data.supplierCode))}
              </tbody>
            </table>

            <!-- SECTION A -->
            <div class="section-banner">SECTION A - SUPPLIER MASTER &amp; E-INVOICING INFORMATION</div>

            <div class="subsection-title">A1. Supplier Legal Information</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('[MANDATORY] Legal Name', val(a1?.legalName))}
                ${row('[CONDITIONAL] Trading Name', val(a1?.tradingName))}
                ${row('[MANDATORY] Legal Form', val(a1?.legalForm))}
                ${row('[MANDATORY] Country of Incorporation', val(a1?.countryOfIncorporation))}
                ${row('[MANDATORY] Trade / Commercial Licence Number', val(a1?.tradeLicenceNumber))}
                ${row('[MANDATORY] Licence Issuing Authority', val(a1?.licenceIssuingAuthority))}
                ${row('[MANDATORY] Licence Issue Date', val(formatDate(a1?.licenceIssueDate)))}
                ${row('[MANDATORY] Licence Expiry Date', val(formatDate(a1?.licenceExpiryDate)))}
                ${row('[CONDITIONAL] Certificate of Incorporation Number, where applicable', val(a1?.certificateOfIncorporationNumber))}
                ${row('[MANDATORY] Corporate Tax Registration / Tax Identification Number', val(a1?.corporateTaxNumber))}
                ${row('[MANDATORY] VAT Registration Number / TRN, where applicable', val(a1?.vatRegistrationNumber))}
                ${row('[MANDATORY] Website', val(a1?.website))}
                ${row('[MANDATORY] Main Telephone Number', val(a1?.mainTelephoneNumber))}
                ${row('[MANDATORY] General Email Address', val(a1?.generalEmailAddress))}
              </tbody>
            </table>

            <div class="subsection-title">A2. Registered and Business Address</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('[MANDATORY] Registered Address', val(a2?.registeredAddress))}
                ${row('[MANDATORY] Actual Place of Business', val(a2?.actualPlaceOfBusiness || (a2?.isActualSameAsRegistered ? a2?.registeredAddress : null)))}
                ${row('[MANDATORY] Address Line 1', val(a2?.addressLine1))}
                ${row('[CONDITIONAL] Address Line 2', val(a2?.addressLine2))}
                ${row('[MANDATORY] City', val(a2?.city))}
                ${row('[MANDATORY] Emirate / State / Province', val(a2?.emirateStateProvince))}
                ${row('[MANDATORY] Country', val(a2?.country))}
                ${row('[CONDITIONAL] Postal Code, where applicable', val(a2?.postalCode))}
                ${row('[CONDITIONAL] PO Box, where applicable', val(a2?.poBox))}
                ${row('[MANDATORY] Is the actual place of business the same as the registered address?', yesNo(a2?.isActualSameAsRegistered))}
              </tbody>
            </table>

            <div class="subsection-title">A3. UAE e-Invoicing Information</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('[MANDATORY] Supplier Legal Name for e-Invoicing', val(a3?.supplierLegalNameForEInvoicing))}
                ${row('[CONDITIONAL] Seller Tax Identifier / TRN', val(a3?.sellerTaxIdentifierTrn))}
                ${row('[CONDITIONAL] Seller Electronic Address', val(a3?.sellerElectronicAddress))}
                ${row('[CONDITIONAL] Electronic Address Scheme Identifier', val(a3?.electronicAddressSchemeId))}
                ${row('[MANDATORY] Legal Registration Identifier', val(a3?.legalRegistrationIdentifier))}
                ${row('[MANDATORY] Legal Registration Identifier Type', val(a3?.legalRegistrationIdentifierType))}
                ${row('[MANDATORY] Country Code', val(a3?.countryCode))}
                ${row('[CONDITIONAL] Emirate / Country Subdivision Code', val(a3?.emirateSubdivisionCode))}
                ${row('[MANDATORY] Preferred e-Invoicing Contact Email', val(a3?.preferredEInvoicingContactEmail))}
                ${row('[CONDITIONAL] ERP / Accounting System Used', val(a3?.erpAccountingSystemUsed))}
                ${row('[CONDITIONAL] e-Invoicing Service Provider / Accredited Service Provider, if appointed', val(a3?.eInvoicingServiceProvider))}
                ${row('[MANDATORY] Peppol ID / electronic invoicing endpoint details, where available', val(a3?.peppolIdEndpointDetails))}
              </tbody>
            </table>
            <div class="footnote">Certain e-Invoicing data elements may be mandatory only where the relevant condition or transaction type applies.</div>

            <!-- SECTION B -->
            <div class="section-banner">SECTION B - AUTHORISED REPRESENTATIVE INFORMATION</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${repRows('AUTHORIZED COMPANY HEAD/ CEO OF THE COMPANY (MANDATORY)', ceoRep)}
                ${repRows('SALES MANAGER (MANDATORY)', salesMgrRep)}
                ${repRows('SALES SUPERVISOR [MANDATORY]', salesSupRep)}
                ${repRows('SALES MAN [MANDATORY]', salesManRep)}
                ${repRows('PO &amp; PURCHASE', poRep, true)}
                ${repRows('ACCOUNTS DEPARTMENT', accountsRep, true)}
              </tbody>
            </table>

            <!-- SECTION C -->
            <div class="section-banner">SECTION C - BUSINESS PREMISES &amp; RISK INFORMATION</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Requirement / Question</th><th class="col-value">Response / Details</th></tr>
              </thead>
              <tbody>
                ${riskRow('Supplier has an actual place of business compatible with its activities.', c?.isActualPlaceCompatible, c?.actualPlaceCompatibleDetails)}
                ${riskRow('Address / premises can be verified electronically or by field visit.', c?.canBeVerified, c?.canBeVerifiedDetails)}
                ${riskRow('Supplier has changed its address more than twice in the previous 12 months.', c?.changedAddressMoreThanTwice, c?.changedAddressDetails)}
                ${riskRow('Supplier has changed key employees or key contact persons more than twice in the previous 12 months.', c?.changedKeyEmployeesMoreThanTwice, c?.changedKeyEmployeesDetails)}
                ${riskRow('Supplier has undertaken transactions disproportionate or unexpected in volume, value, or nature compared with its business size or history.', c?.disproportionateTransactions, c?.disproportionateTransactionsDetails)}
              </tbody>
            </table>

            <div class="subsection-title">Explanation of Risk Indicators</div>
            <div class="footnote">Where any risk indicator above is answered &ldquo;Yes&rdquo;, provide the commercial explanation and relevant supporting information.</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('Commercial explanation / supporting details', val(c?.commercialExplanation))}
              </tbody>
            </table>

            <!-- SECTION D -->
            <div class="section-banner">SECTION D - BUSINESS &amp; TRANSACTION PROFILE</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('[MANDATORY] Nature of Business', val(d?.natureOfBusiness))}
                ${row('[MANDATORY] Main Products / Services', val(d?.mainProductsServices))}
                ${row('[MANDATORY] Main Business Activities', val(d?.mainBusinessActivities))}
                ${row('[MANDATORY] Expected Annual Transaction Value with Customer', val(d?.expectedAnnualTransactionValue != null ? d.expectedAnnualTransactionValue.toLocaleString() : null))}
                ${row('[MANDATORY] Expected Transaction Frequency', val(d?.expectedTransactionFrequency))}
                ${row('[MANDATORY] Currency Normally Used', val(d?.currencyNormallyUsed))}
                ${row('[MANDATORY] Main Countries of Operation', val(d?.mainCountriesOfOperation))}
                ${row('[MANDATORY] Whether Supplier Acts as an Intermediary', yesNo(d?.actsAsIntermediary))}
                ${row('[CONDITIONAL] If intermediary: commercial reason', val(d?.intermediaryCommercialReason))}
                ${row('[MANDATORY] Whether Supplier Uses Third-Party Payment Accounts', yesNo(d?.usesThirdPartyPaymentAccounts))}
                ${row('[CONDITIONAL] If third-party payment account: explanation and supporting documentation', val(d?.thirdPartyPaymentExplanation))}
              </tbody>
            </table>

            <!-- SECTION E -->
            <div class="section-banner">SECTION E - BANK INFORMATION</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('[MANDATORY] Bank Name', val(e?.bankName))}
                ${row('[MANDATORY] Bank Country', val(e?.bankCountry))}
                ${row('[MANDATORY] Account Holder Name', val(e?.accountHolderName))}
                ${row('[MANDATORY] IBAN', val(e?.iban))}
                ${row('[CONDITIONAL] Account Number, where applicable', val(e?.accountNumber))}
                ${row('[MANDATORY] SWIFT / BIC', val(e?.swiftBic))}
                ${row('[MANDATORY] Currency', val(e?.currency))}
                ${row('[MANDATORY] The bank account belongs to the supplier and is used for business transactions.', yesNo(e?.belongsToSupplierForBusiness))}
              </tbody>
            </table>

            <!-- SECTION F -->
            <div class="section-banner">SECTION F - ENHANCED VERIFICATION INFORMATION</div>
            <div class="footnote">Complete where supplier transactions meet or are expected to meet the enhanced verification threshold. Response options: Yes / No / Not Applicable / To Be Assessed by Recipient.</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Enhanced verification item</th><th class="col-value">Response</th></tr>
              </thead>
              <tbody>
                ${row('AED 375,000 threshold met / expected to be met', enhancedOptions(f?.threshold375kMet))}
                ${row('Written confirmation from an authorised UAE bank attached', enhancedOptions(f?.uaeBankConfirmationAttached))}
                ${row('Public website / business profile available', enhancedOptions(f?.publicWebsiteAvailable))}
                ${row('Client / customer references or recommendations available, where applicable', enhancedOptions(f?.clientReferencesAvailable))}
                ${row('Public or business information reviewed', enhancedOptions(f?.publicInfoReviewed))}
                ${row('Any adverse information identified', enhancedOptions(f?.adverseInfoIdentified))}
              </tbody>
            </table>
            <div class="footnote">This section is intended to support enhanced supplier verification where applicable under FTA Decision No. 13 of 2026.</div>

            <!-- SECTION G -->
            <div class="section-banner">SECTION G - DOCUMENTS TO BE ATTACHED</div>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Document checklist</th><th class="col-value">Requirement status</th></tr>
              </thead>
              <tbody>
                ${docRowsHtml}
              </tbody>
            </table>

            <!-- SECTION H -->
            <div class="section-banner">SECTION H - SUPPLIER DECLARATION &amp; CONSENT</div>
            <p class="decl-para">We confirm that the information and documents provided in this form are true, accurate, complete, and current to the best of our knowledge.</p>
            <p class="decl-para">We undertake to notify the recipient of any material change to our legal status, tax registration, business address, authorised representatives, banking details, or other information provided in this form.</p>
            <p class="decl-para">We understand that the information may be used for supplier onboarding, VAT compliance, supplier verification, e-Invoicing readiness, internal controls, and regulatory compliance.</p>
            <table class="kyc-table">
              <thead>
                <tr><th class="col-label">Field / requirement</th><th class="col-value">Supplier response</th></tr>
              </thead>
              <tbody>
                ${row('Authorised Signatory Name', val(decl?.authorisedSignatoryName))}
                ${row('Designation', val(decl?.designation))}
                ${row('Signature', signatureHtml)}
                ${row('Date', val(formatDate(decl?.declarationDate)))}
                ${row('Company Stamp', stampHtml)}
              </tbody>
            </table>

            ${sectionIHtml}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</body>
</html>`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result ?? ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** Triggers native browser print dialog using an isolated iframe with the exact Safari template. */
export function printKycDocument(data: KycPrintData): void {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    window.print();
    return;
  }
  const html = buildOfficialKycHtml(data, false);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(cleanup, 1000);
    }
  }, 250);
}

/** Downloads a self-contained official Safari Hypermarket LLC KYC HTML file (ready to view or Save as PDF). */
export function downloadKycDocument(data: KycPrintData): void {
  const html = buildOfficialKycHtml(data, true);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeCode = (data.supplierCode || 'SUPPLIER').replace(/[^A-Za-z0-9_-]/g, '_');
  const datePart = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Safari_KYC_${safeCode}_${datePart}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Builds KycPrintData for the Admin Dossier (includes Section I - FOR INTERNAL USE ONLY). */
export async function loadAdminDossierPrintData(dossier: FullDossierResponse): Promise<KycPrintData> {
  let signatureDataUrl: string | null = null;
  let companyStampDataUrl: string | null = null;
  let companyStampIsPdf = false;

  if (dossier.declaration?.hasSignature) {
    try {
      const blob = await adminVerificationService.downloadSignature(dossier.supplierId);
      signatureDataUrl = await blobToDataUrl(blob);
    } catch {
      // fallback text shown in template
    }
  }

  if (dossier.declaration?.hasCompanyStamp) {
    try {
      const blob = await adminVerificationService.downloadCompanyStamp(dossier.supplierId);
      companyStampIsPdf = blob.type === 'application/pdf';
      if (!companyStampIsPdf) {
        companyStampDataUrl = await blobToDataUrl(blob);
      }
    } catch {
      // fallback text shown in template
    }
  }

  return {
    supplierCode: dossier.supplierCode,
    supplierName: dossier.supplierName,
    submissionReference: dossier.submissionReference,
    submittedAt: dossier.submittedAt,
    includeSectionI: true,
    header: dossier.header,
    sectionA1: dossier.sectionA1,
    sectionA2: dossier.sectionA2,
    sectionA3: dossier.sectionA3,
    sectionB: dossier.sectionB,
    sectionC: dossier.sectionC,
    sectionD: dossier.sectionD,
    sectionE: dossier.sectionE,
    sectionF: dossier.sectionF,
    documents: dossier.documents.map((doc: AdminDocumentMetadata) => ({
      documentTypeCode: doc.documentTypeCode,
      title: doc.title,
      requirementStatus: doc.requirementStatus,
      uploaded: doc.uploadStatus !== 'Pending' && Boolean(doc.originalFileName),
      fileName: doc.originalFileName,
      uploadStatus: doc.uploadStatus,
    })),
    declaration: dossier.declaration,
    sectionI: dossier.sectionI,
    signatureDataUrl,
    companyStampDataUrl,
    companyStampIsPdf,
  };
}

/** Loads all Supplier-accessible sections (strictly excludes Section I) for Print & Download. */
export async function loadSupplierPrintData(meta: {
  supplierCode: string;
  supplierName: string;
  submittedAt?: string | null;
  submissionReference?: string | null;
}): Promise<KycPrintData> {
  const [hRes, a1Res, a2Res, a3Res, bRes, cRes, dRes, eRes, fRes, gRes, declRes, sigRes, stampRes] =
    await Promise.allSettled([
      supplierSectionService.getHeader(),
      supplierSectionService.getSectionA1(),
      supplierSectionService.getSectionA2(),
      supplierSectionService.getSectionA3(),
      supplierSectionService.getSectionB(),
      supplierSectionService.getSectionC(),
      supplierSectionService.getSectionD(),
      supplierSectionService.getSectionE(),
      supplierSectionService.getSectionF(),
      supplierSectionService.getSectionG(),
      supplierSectionService.getSectionH(),
      supplierSectionService.downloadSignature(),
      supplierSectionService.downloadCompanyStamp(),
    ]);

  let signatureDataUrl: string | null = null;
  if (sigRes.status === 'fulfilled' && sigRes.value.size > 0) {
    try {
      signatureDataUrl = await blobToDataUrl(sigRes.value);
    } catch {
      // ignore
    }
  }

  let companyStampDataUrl: string | null = null;
  let companyStampIsPdf = false;
  if (stampRes.status === 'fulfilled' && stampRes.value.size > 0) {
    companyStampIsPdf = stampRes.value.type === 'application/pdf';
    if (!companyStampIsPdf) {
      try {
        companyStampDataUrl = await blobToDataUrl(stampRes.value);
      } catch {
        // ignore
      }
    }
  }

  const h = hRes.status === 'fulfilled' ? hRes.value : null;
  const a1 = a1Res.status === 'fulfilled' ? a1Res.value : null;
  const a2 = a2Res.status === 'fulfilled' ? a2Res.value : null;
  const a3 = a3Res.status === 'fulfilled' ? a3Res.value : null;
  const b = bRes.status === 'fulfilled' ? bRes.value : null;
  const c = cRes.status === 'fulfilled' ? cRes.value : null;
  const d = dRes.status === 'fulfilled' ? dRes.value : null;
  const e = eRes.status === 'fulfilled' ? eRes.value : null;
  const f = fRes.status === 'fulfilled' ? fRes.value : null;
  const g = gRes.status === 'fulfilled' ? gRes.value : null;
  const decl = declRes.status === 'fulfilled' ? declRes.value : null;

  return {
    supplierCode: meta.supplierCode,
    supplierName: meta.supplierName,
    submissionReference: meta.submissionReference,
    submittedAt: meta.submittedAt,
    includeSectionI: false, // STRICTLY NEVER INCLUDED FOR SUPPLIERS
    header: h
      ? {
          supplierName: h.supplierName,
          dateSubmitted: h.dateSubmitted ?? meta.submittedAt ?? null,
          recipientCustomer: h.recipientCustomer || 'Safari Hypermarket LLC',
          supplierReferenceCode: h.supplierReferenceCode ?? meta.supplierCode,
          updatedAt: h.updatedAt ?? null,
        }
      : null,
    sectionA1: a1
      ? {
          legalName: a1.legalName,
          tradingNameDiffers: Boolean(a1.tradingNameDiffers),
          tradingName: a1.tradingName ?? null,
          legalForm: a1.legalForm,
          countryOfIncorporation: a1.countryOfIncorporation,
          tradeLicenceNumber: a1.tradeLicenceNumber,
          licenceIssuingAuthority: a1.licenceIssuingAuthority,
          licenceIssueDate: a1.licenceIssueDate ?? null,
          licenceExpiryDate: a1.licenceExpiryDate ?? null,
          certificateOfIncorporationNumber: a1.certificateOfIncorporationNumber ?? null,
          corporateTaxNumber: a1.corporateTaxNumber ?? null,
          isVatRegistered: Boolean(a1.isVatRegistered),
          vatRegistrationNumber: a1.vatRegistrationNumber ?? null,
          website: a1.website ?? null,
          mainTelephoneNumber: a1.mainTelephoneNumber,
          generalEmailAddress: a1.generalEmailAddress,
          updatedAt: a1.updatedAt ?? null,
        }
      : null,
    sectionA2: a2
      ? {
          isActualSameAsRegistered: Boolean(a2.isActualSameAsRegistered),
          registeredAddress: a2.registeredAddress,
          actualPlaceOfBusiness: a2.actualPlaceOfBusiness ?? null,
          addressLine1: a2.addressLine1,
          addressLine2: a2.addressLine2 ?? null,
          city: a2.city,
          emirateStateProvince: a2.emirateStateProvince,
          country: a2.country,
          postalCode: a2.postalCode ?? null,
          poBox: a2.poBox ?? null,
          updatedAt: a2.updatedAt ?? null,
        }
      : null,
    sectionA3: a3
      ? {
          supplierLegalNameForEInvoicing: a3.supplierLegalNameForEInvoicing,
          sellerTaxIdentifierTrn: a3.sellerTaxIdentifierTrn ?? '',
          sellerElectronicAddress: a3.sellerElectronicAddress ?? '',
          electronicAddressSchemeId: a3.electronicAddressSchemeId ?? null,
          legalRegistrationIdentifier: a3.legalRegistrationIdentifier,
          legalRegistrationIdentifierType: a3.legalRegistrationIdentifierType,
          countryCode: a3.countryCode,
          emirateSubdivisionCode: a3.emirateSubdivisionCode ?? null,
          preferredEInvoicingContactEmail: a3.preferredEInvoicingContactEmail,
          erpAccountingSystemUsed: a3.erpAccountingSystemUsed ?? '',
          eInvoicingServiceProvider: a3.eInvoicingServiceProvider ?? null,
          isPeppolIdAvailable: Boolean(a3.isPeppolIdAvailable),
          peppolIdEndpointDetails: a3.peppolIdEndpointDetails ?? null,
          updatedAt: a3.updatedAt ?? null,
        }
      : null,
    sectionB: b
      ? {
          representatives: b.representatives.map((r, idx) => ({
            id: r.id ?? idx + 1,
            roleType: r.roleType,
            name: r.name ?? '',
            email: r.email ?? '',
            phone: r.phone ?? '',
            isMandatory: Boolean(r.isMandatory),
          })),
        }
      : null,
    sectionC: c
      ? {
          isActualPlaceCompatible: Boolean(c.isActualPlaceCompatible),
          actualPlaceCompatibleDetails: c.actualPlaceCompatibleDetails ?? null,
          canBeVerified: Boolean(c.canBeVerified),
          canBeVerifiedDetails: c.canBeVerifiedDetails ?? null,
          changedAddressMoreThanTwice: Boolean(c.changedAddressMoreThanTwice),
          changedAddressDetails: c.changedAddressDetails ?? null,
          changedKeyEmployeesMoreThanTwice: Boolean(c.changedKeyEmployeesMoreThanTwice),
          changedKeyEmployeesDetails: c.changedKeyEmployeesDetails ?? null,
          disproportionateTransactions: Boolean(c.disproportionateTransactions),
          disproportionateTransactionsDetails: c.disproportionateTransactionsDetails ?? null,
          commercialExplanation: c.commercialExplanation ?? null,
          updatedAt: c.updatedAt ?? null,
        }
      : null,
    sectionD: d
      ? {
          natureOfBusiness: d.natureOfBusiness,
          mainProductsServices: d.mainProductsServices,
          mainBusinessActivities: d.mainBusinessActivities,
          expectedAnnualTransactionValue:
            d.expectedAnnualTransactionValue == null
              ? null
              : Number(d.expectedAnnualTransactionValue),
          expectedTransactionFrequency: d.expectedTransactionFrequency,
          currencyNormallyUsed: d.currencyNormallyUsed,
          mainCountriesOfOperation: d.mainCountriesOfOperation,
          actsAsIntermediary: Boolean(d.actsAsIntermediary),
          intermediaryCommercialReason: d.intermediaryCommercialReason ?? null,
          usesThirdPartyPaymentAccounts: Boolean(d.usesThirdPartyPaymentAccounts),
          thirdPartyPaymentExplanation: d.thirdPartyPaymentExplanation ?? null,
          updatedAt: d.updatedAt ?? null,
        }
      : null,
    sectionE: e
      ? {
          bankName: e.bankName,
          bankCountry: e.bankCountry,
          accountHolderName: e.accountHolderName,
          iban: e.iban,
          accountNumber: e.accountNumber ?? null,
          swiftBic: e.swiftBic ?? null,
          currency: e.currency,
          belongsToSupplierForBusiness: Boolean(e.belongsToSupplierForBusiness),
          updatedAt: e.updatedAt ?? null,
        }
      : null,
    sectionF: f
      ? {
          threshold375kMet: f.threshold375kMet ?? '',
          uaeBankConfirmationAttached: f.uaeBankConfirmationAttached ?? '',
          publicWebsiteAvailable: f.publicWebsiteAvailable ?? '',
          clientReferencesAvailable: f.clientReferencesAvailable ?? '',
          publicInfoReviewed: f.publicInfoReviewed ?? '',
          adverseInfoIdentified: f.adverseInfoIdentified ?? '',
          updatedAt: f.updatedAt ?? null,
        }
      : null,
    documents: (g?.items ?? []).map((item) => ({
      documentTypeCode: item.code,
      title: item.title,
      requirementStatus: item.requirement,
      uploaded: Boolean(item.document),
      fileName: item.document?.fileName ?? null,
      uploadStatus: item.document?.uploadStatus ?? null,
    })),
    declaration: decl
      ? {
          confirmTrueAccurate: Boolean(decl.confirmTrueAccurate),
          undertakeNotifyChanges: Boolean(decl.undertakeNotifyChanges),
          understandComplianceUse: Boolean(decl.understandComplianceUse),
          authorisedSignatoryName: decl.authorisedSignatoryName,
          designation: decl.designation,
          declarationDate: decl.declarationDate ?? null,
          hasSignature: Boolean(signatureDataUrl),
          hasCompanyStamp: Boolean(companyStampDataUrl) || companyStampIsPdf,
        }
      : null,
    signatureDataUrl,
    companyStampDataUrl,
    companyStampIsPdf,
  };
}
