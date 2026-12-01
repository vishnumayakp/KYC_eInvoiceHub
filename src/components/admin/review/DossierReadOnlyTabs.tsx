import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { adminVerificationService } from '../../../services/adminVerificationService';
import type { FullDossierResponse, RiskFlag } from '../../../types/adminReview';
import { DECLARATION_STATEMENTS } from '../../../types/submission';
import { formatIbanGroups } from '../../../utils/validation';

function formatDateValue(iso: string | null | undefined): string {
  if (!iso) return 'Not provided';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}

function formatBoolValue(val: boolean | null | undefined): string {
  if (val === null || val === undefined) return 'Not provided';
  return val ? 'Yes' : 'No';
}

function displayText(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return 'Not provided';
  const s = String(val).trim();
  return s.length > 0 ? s : 'Not provided';
}

interface FieldRowProps {
  label: string;
  value: string;
  copyValue?: string | null;
  mono?: boolean;
  flag?: RiskFlag;
}

function ReadOnlyField({ label, value, copyValue, mono = false, flag }: FieldRowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!copyValue) return;
    try {
      await navigator.clipboard?.writeText(copyValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Box sx={{ py: 0.75 }}>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {label}
          </Typography>
          {flag && (
            <Tooltip title={flag.message}>
              <WarningAmberIcon
                fontSize="small"
                color={flag.severity === 'High' ? 'error' : 'warning'}
                aria-label={`Flagged: ${flag.message}`}
                data-testid={`field-risk-marker-${flag.code}`}
                sx={{ fontSize: 16 }}
              />
            </Tooltip>
          )}
        </Stack>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.25 }}>
          <Typography
            variant="body2"
            color={value === 'Not provided' ? 'text.secondary' : 'text.primary'}
            sx={{
              fontWeight: value === 'Not provided' ? 400 : 600,
              fontStyle: value === 'Not provided' ? 'italic' : 'normal',
              fontFamily: mono ? 'monospace' : 'inherit',
              wordBreak: 'break-word',
            }}
          >
            {value}
          </Typography>
          {copyValue && (
            <Tooltip title={copied ? 'Copied!' : `Copy ${label}`}>
              <IconButton
                size="small"
                onClick={() => void handleCopy()}
                aria-label={`Copy ${label}`}
              >
                <ContentCopyIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>
    </Grid>
  );
}

function findFlag(flags: RiskFlag[], predicate: (f: RiskFlag) => boolean): RiskFlag | undefined {
  return flags.find(predicate);
}

export function OverviewTab({ dossier }: { dossier: FullDossierResponse }) {
  const licenceExpiry = dossier.sectionA1?.licenceExpiryDate;
  const daysUntilExpiry = licenceExpiry
    ? Math.ceil((new Date(licenceExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const sectionIChecksDone = [
    dossier.sectionI.standardVerificationCompleted,
    dossier.sectionI.tradeLicenceVerified,
    dossier.sectionI.trnVerified !== 'NA',
    dossier.sectionI.addressVerified,
    dossier.sectionI.authorisedRepresentativeVerified,
    dossier.sectionI.bankDetailsVerified,
    dossier.sectionI.supportingDocumentsComplete,
    dossier.sectionI.publicSourceReviewCompleted !== 'NA',
  ].filter(Boolean).length;

  return (
    <Grid container spacing={2.5} data-testid="dossier-tab-overview">
      <Grid size={{ xs: 12, md: 6 }}>
        <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
          <CardContent>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
              Supplier Summary
            </Typography>
            <Grid container spacing={1}>
              <ReadOnlyField label="Supplier Name" value={displayText(dossier.supplierName)} />
              <ReadOnlyField label="Supplier ID" value={displayText(dossier.supplierCode)} mono />
              <ReadOnlyField label="Username" value={displayText(dossier.username)} />
              <ReadOnlyField label="Email" value={displayText(dossier.email)} />
              <ReadOnlyField label="Submission Reference" value={displayText(dossier.submissionReference)} mono />
              <ReadOnlyField label="Internal Checklist Progress" value={`${sectionIChecksDone} of 8 core checks done`} />
            </Grid>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
          <CardContent>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
              Key Verification Facts
            </Typography>
            <Grid container spacing={1}>
              <ReadOnlyField
                label="Trade Licence Expiry"
                value={
                  licenceExpiry
                    ? `${formatDateValue(licenceExpiry)}${daysUntilExpiry !== null ? ` (${daysUntilExpiry >= 0 ? `${daysUntilExpiry}d left` : `Expired ${Math.abs(daysUntilExpiry)}d ago`})` : ''}`
                    : 'Not provided'
                }
                flag={findFlag(dossier.riskFlags, (f) => f.code.includes('LICENCE'))}
              />
              <ReadOnlyField
                label="VAT Status"
                value={
                  dossier.sectionA1
                    ? dossier.sectionA1.isVatRegistered
                      ? `Registered (${displayText(dossier.sectionA1.vatRegistrationNumber)})`
                      : 'Not VAT Registered'
                    : 'Not provided'
                }
                copyValue={dossier.sectionA1?.vatRegistrationNumber}
              />
              <ReadOnlyField
                label="Expected Annual Value"
                value={
                  dossier.sectionD?.expectedAnnualTransactionValue != null
                    ? `${dossier.sectionD.currencyNormallyUsed || 'AED'} ${dossier.sectionD.expectedAnnualTransactionValue.toLocaleString()}`
                    : 'Not provided'
                }
              />
              <ReadOnlyField
                label="Bank Country"
                value={displayText(dossier.sectionE?.bankCountry)}
                flag={findFlag(dossier.riskFlags, (f) => f.code.includes('BANK_COUNTRY'))}
              />
            </Grid>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}

export function SectionA1Tab({ dossier }: { dossier: FullDossierResponse }) {
  const a1 = dossier.sectionA1;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-a1">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section A1 — Supplier Legal Information
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="Legal Name" value={displayText(a1?.legalName)} />
          <ReadOnlyField label="Trading Name" value={displayText(a1?.tradingName)} />
          <ReadOnlyField label="Legal Form" value={displayText(a1?.legalForm)} />
          <ReadOnlyField label="Country of Incorporation" value={displayText(a1?.countryOfIncorporation)} />
          <ReadOnlyField
            label="Trade Licence Number"
            value={displayText(a1?.tradeLicenceNumber)}
            copyValue={a1?.tradeLicenceNumber}
            mono
          />
          <ReadOnlyField label="Issuing Authority" value={displayText(a1?.licenceIssuingAuthority)} />
          <ReadOnlyField label="Licence Issue Date" value={formatDateValue(a1?.licenceIssueDate)} />
          <ReadOnlyField
            label="Licence Expiry Date"
            value={formatDateValue(a1?.licenceExpiryDate)}
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('LICENCE'))}
          />
          <ReadOnlyField label="Certificate of Incorporation" value={displayText(a1?.certificateOfIncorporationNumber)} />
          <ReadOnlyField label="Corporate Tax Number" value={displayText(a1?.corporateTaxNumber)} />
          <ReadOnlyField label="VAT Registered" value={formatBoolValue(a1?.isVatRegistered)} />
          <ReadOnlyField
            label="VAT Registration Number (TRN)"
            value={displayText(a1?.vatRegistrationNumber)}
            copyValue={a1?.vatRegistrationNumber}
            mono
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('TRN'))}
          />
          <ReadOnlyField label="Website" value={displayText(a1?.website)} />
          <ReadOnlyField label="Main Telephone" value={displayText(a1?.mainTelephoneNumber)} />
          <ReadOnlyField label="General Email" value={displayText(a1?.generalEmailAddress)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionA2Tab({ dossier }: { dossier: FullDossierResponse }) {
  const a2 = dossier.sectionA2;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-a2">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section A2 — Registered &amp; Business Address
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="Registered Address" value={displayText(a2?.registeredAddress)} />
          <ReadOnlyField label="Actual Place Same as Registered" value={formatBoolValue(a2?.isActualSameAsRegistered)} />
          <ReadOnlyField label="Actual Place of Business" value={displayText(a2?.actualPlaceOfBusiness)} />
          <ReadOnlyField label="Address Line 1" value={displayText(a2?.addressLine1)} />
          <ReadOnlyField label="Address Line 2" value={displayText(a2?.addressLine2)} />
          <ReadOnlyField label="City" value={displayText(a2?.city)} />
          <ReadOnlyField label="Emirate / State / Province" value={displayText(a2?.emirateStateProvince)} />
          <ReadOnlyField label="Country" value={displayText(a2?.country)} />
          <ReadOnlyField label="Postal Code" value={displayText(a2?.postalCode)} />
          <ReadOnlyField label="P.O. Box" value={displayText(a2?.poBox)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionA3Tab({ dossier }: { dossier: FullDossierResponse }) {
  const a3 = dossier.sectionA3;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-a3">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section A3 — UAE e-Invoicing Information
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="Legal Name for e-Invoicing" value={displayText(a3?.supplierLegalNameForEInvoicing)} />
          <ReadOnlyField
            label="Seller Tax Identifier (TRN)"
            value={displayText(a3?.sellerTaxIdentifierTrn)}
            copyValue={a3?.sellerTaxIdentifierTrn}
            mono
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('TRN'))}
          />
          <ReadOnlyField label="Seller Electronic Address" value={displayText(a3?.sellerElectronicAddress)} />
          <ReadOnlyField label="Electronic Address Scheme ID" value={displayText(a3?.electronicAddressSchemeId)} />
          <ReadOnlyField label="Legal Registration Identifier" value={displayText(a3?.legalRegistrationIdentifier)} />
          <ReadOnlyField label="Legal Registration Identifier Type" value={displayText(a3?.legalRegistrationIdentifierType)} />
          <ReadOnlyField label="Country Code" value={displayText(a3?.countryCode)} />
          <ReadOnlyField label="Emirate Subdivision Code" value={displayText(a3?.emirateSubdivisionCode)} />
          <ReadOnlyField label="Preferred e-Invoicing Contact Email" value={displayText(a3?.preferredEInvoicingContactEmail)} />
          <ReadOnlyField label="ERP / Accounting System" value={displayText(a3?.erpAccountingSystemUsed)} />
          <ReadOnlyField label="e-Invoicing Service Provider" value={displayText(a3?.eInvoicingServiceProvider)} />
          <ReadOnlyField label="Peppol ID Available" value={formatBoolValue(a3?.isPeppolIdAvailable)} />
          <ReadOnlyField label="Peppol ID / Endpoint Details" value={displayText(a3?.peppolIdEndpointDetails)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionBTab({ dossier }: { dossier: FullDossierResponse }) {
  const reps = dossier.sectionB?.representatives ?? [];
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-b">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section B — Authorised Representatives
        </Typography>
        {reps.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Not provided
          </Typography>
        ) : (
          <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: 'action.hover' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reps.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell sx={{ fontWeight: 600 }}>{r.roleType}</TableCell>
                    <TableCell>{displayText(r.name)}</TableCell>
                    <TableCell>{displayText(r.email)}</TableCell>
                    <TableCell>{displayText(r.phone)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function SectionCTab({ dossier }: { dossier: FullDossierResponse }) {
  const c = dossier.sectionC;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-c">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section C — Business Premises &amp; Risk Indicators
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField
            label="Actual Place Compatible with Business"
            value={formatBoolValue(c?.isActualPlaceCompatible)}
            flag={findFlag(dossier.riskFlags, (f) => f.relatedSection === 'C' && f.severity === 'Medium')}
          />
          <ReadOnlyField label="Premises Details" value={displayText(c?.actualPlaceCompatibleDetails)} />
          <ReadOnlyField label="Can Be Verified" value={formatBoolValue(c?.canBeVerified)} />
          <ReadOnlyField label="Verification Details" value={displayText(c?.canBeVerifiedDetails)} />
          <ReadOnlyField
            label="Changed Address > 2 Times"
            value={formatBoolValue(c?.changedAddressMoreThanTwice)}
            flag={findFlag(dossier.riskFlags, (f) => f.relatedSection === 'C' && f.severity === 'High')}
          />
          <ReadOnlyField label="Address Change Details" value={displayText(c?.changedAddressDetails)} />
          <ReadOnlyField label="Changed Key Employees > 2 Times" value={formatBoolValue(c?.changedKeyEmployeesMoreThanTwice)} />
          <ReadOnlyField label="Key Employee Change Details" value={displayText(c?.changedKeyEmployeesDetails)} />
          <ReadOnlyField label="Disproportionate Transactions" value={formatBoolValue(c?.disproportionateTransactions)} />
          <ReadOnlyField label="Transaction Details" value={displayText(c?.disproportionateTransactionsDetails)} />
          <ReadOnlyField label="Commercial Explanation" value={displayText(c?.commercialExplanation)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionDTab({ dossier }: { dossier: FullDossierResponse }) {
  const d = dossier.sectionD;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-d">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section D — Business &amp; Transaction Profile
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="Nature of Business" value={displayText(d?.natureOfBusiness)} />
          <ReadOnlyField label="Main Products / Services" value={displayText(d?.mainProductsServices)} />
          <ReadOnlyField label="Main Business Activities" value={displayText(d?.mainBusinessActivities)} />
          <ReadOnlyField
            label="Expected Annual Transaction Value"
            value={d?.expectedAnnualTransactionValue != null ? d.expectedAnnualTransactionValue.toLocaleString() : 'Not provided'}
          />
          <ReadOnlyField label="Expected Transaction Frequency" value={displayText(d?.expectedTransactionFrequency)} />
          <ReadOnlyField label="Currency Normally Used" value={displayText(d?.currencyNormallyUsed)} />
          <ReadOnlyField label="Main Countries of Operation" value={displayText(d?.mainCountriesOfOperation)} />
          <ReadOnlyField
            label="Acts as Intermediary"
            value={formatBoolValue(d?.actsAsIntermediary)}
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('INTERMEDIARY'))}
          />
          <ReadOnlyField label="Intermediary Commercial Reason" value={displayText(d?.intermediaryCommercialReason)} />
          <ReadOnlyField
            label="Uses Third-Party Payment Accounts"
            value={formatBoolValue(d?.usesThirdPartyPaymentAccounts)}
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('THIRD_PARTY'))}
          />
          <ReadOnlyField label="Third-Party Payment Explanation" value={displayText(d?.thirdPartyPaymentExplanation)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionETab({ dossier }: { dossier: FullDossierResponse }) {
  const e = dossier.sectionE;
  const formattedIban = e?.iban ? formatIbanGroups(e.iban) : 'Not provided';
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-e">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section E — Bank Information
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="Bank Name" value={displayText(e?.bankName)} />
          <ReadOnlyField
            label="Bank Country"
            value={displayText(e?.bankCountry)}
            flag={findFlag(dossier.riskFlags, (f) => f.code.includes('BANK_COUNTRY'))}
          />
          <ReadOnlyField label="Account Holder Name" value={displayText(e?.accountHolderName)} />
          <ReadOnlyField label="IBAN" value={formattedIban} copyValue={e?.iban} mono />
          <ReadOnlyField label="Account Number" value={displayText(e?.accountNumber)} mono />
          <ReadOnlyField label="SWIFT / BIC" value={displayText(e?.swiftBic)} mono />
          <ReadOnlyField label="Currency" value={displayText(e?.currency)} />
          <ReadOnlyField label="Account Belongs to Supplier" value={formatBoolValue(e?.belongsToSupplierForBusiness)} />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function SectionFTab({ dossier }: { dossier: FullDossierResponse }) {
  const f = dossier.sectionF;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-f">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section F — Enhanced Verification
        </Typography>
        <Grid container spacing={1.5}>
          <ReadOnlyField label="AED 375,000 Threshold Met" value={displayText(f?.threshold375kMet)} />
          <ReadOnlyField
            label="UAE Bank Confirmation Attached"
            value={displayText(f?.uaeBankConfirmationAttached)}
            flag={findFlag(dossier.riskFlags, (fFlag) => fFlag.code.includes('BANK_CONF'))}
          />
          <ReadOnlyField label="Public Website Available" value={displayText(f?.publicWebsiteAvailable)} />
          <ReadOnlyField label="Client References Available" value={displayText(f?.clientReferencesAvailable)} />
          <ReadOnlyField label="Public Info Reviewed" value={displayText(f?.publicInfoReviewed)} />
          <ReadOnlyField
            label="Adverse Info Identified"
            value={displayText(f?.adverseInfoIdentified)}
            flag={findFlag(dossier.riskFlags, (fFlag) => fFlag.code.includes('ADVERSE'))}
          />
        </Grid>
      </CardContent>
    </Card>
  );
}

export function DeclarationTab({ dossier }: { dossier: FullDossierResponse }) {
  const dec = dossier.declaration;
  const [sigUrl, setSigUrl] = useState<string | null>(null);
  const [stampUrl, setStampUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let localSig: string | null = null;
    let localStamp: string | null = null;

    if (dec?.hasSignature) {
      void adminVerificationService
        .downloadSignature(dossier.supplierId)
        .then((blob) => {
          if (!active) return;
          localSig = URL.createObjectURL(blob);
          setSigUrl(localSig);
        })
        .catch(() => {});
    }

    if (dec?.hasCompanyStamp) {
      void adminVerificationService
        .downloadCompanyStamp(dossier.supplierId)
        .then((blob) => {
          if (!active) return;
          localStamp = URL.createObjectURL(blob);
          setStampUrl(localStamp);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (localSig) URL.revokeObjectURL(localSig);
      if (localStamp) URL.revokeObjectURL(localStamp);
    };
  }, [dossier.supplierId, dec?.hasSignature, dec?.hasCompanyStamp]);

  const accepted = [
    dec?.confirmTrueAccurate,
    dec?.undertakeNotifyChanges,
    dec?.understandComplianceUse,
  ];

  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }} data-testid="dossier-tab-h">
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
          Section H — Supplier Declaration &amp; Consent
        </Typography>

        <Stack spacing={1} sx={{ mb: 2.5 }}>
          {DECLARATION_STATEMENTS.map((stmt, idx) => (
            <Stack key={stmt} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
              <CheckCircleIcon
                fontSize="small"
                color={accepted[idx] ? 'success' : 'disabled'}
                sx={{ mt: 0.25 }}
              />
              <Typography variant="body2">{stmt}</Typography>
            </Stack>
          ))}
        </Stack>

        <Divider sx={{ my: 2 }} />

        <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
          <ReadOnlyField label="Authorised Signatory Name" value={displayText(dec?.authorisedSignatoryName)} />
          <ReadOnlyField label="Designation" value={displayText(dec?.designation)} />
          <ReadOnlyField label="Declaration Date" value={formatDateValue(dec?.declarationDate)} />
        </Grid>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 700 }}>
                Authorised Signature
              </Typography>
              {sigUrl ? (
                <Box component="img" src={sigUrl} alt="Supplier signature" sx={{ maxWidth: '100%', maxHeight: 140, objectFit: 'contain' }} />
              ) : (
                <Chip label={dec?.hasSignature ? 'Signature uploaded' : 'Not provided'} size="small" variant="outlined" />
              )}
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 700 }}>
                Company Stamp
              </Typography>
              {stampUrl ? (
                <Box component="img" src={stampUrl} alt="Supplier company stamp" sx={{ maxWidth: '100%', maxHeight: 140, objectFit: 'contain' }} />
              ) : (
                <Chip label={dec?.hasCompanyStamp ? 'Company stamp uploaded' : 'Not provided'} size="small" variant="outlined" />
              )}
            </Paper>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}
