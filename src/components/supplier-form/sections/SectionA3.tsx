import { useEffect, useState } from 'react';
import { Alert, Button, Chip, Collapse, Divider, Grid, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useWatch } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionA3Schema, type SectionA3FormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import { ELECTRONIC_ADDRESS_SCHEMES, EMIRATES, REGISTRATION_ID_TYPES } from '../../../constants/referenceData';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormSelectField, FormTextField, FormYesNoField } from '../fields/FormFields';

export default function SectionA3() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'A3');

  const {
    form: { control, setValue },
    loading,
    saving,
    saveSuccess,
    setSaveSuccess,
    errorBanner,
    concurrencyError,
    reload,
    handleSaveOnly,
    handleSaveAndNext,
    errors,
    isDirty,
    isLocked,
    serverWarnings,
  } = useSectionForm<SectionA3FormValues>({
    sectionCode: 'A3',
    schema: sectionA3Schema,
    defaultValues: {
      supplierLegalNameForEInvoicing: '',
      sellerTaxIdentifierTrn: '',
      sellerElectronicAddress: '',
      electronicAddressSchemeId: '',
      legalRegistrationIdentifier: '',
      legalRegistrationIdentifierType: 'CRN',
      countryCode: 'AE',
      emirateSubdivisionCode: 'DU',
      preferredEInvoicingContactEmail: '',
      erpAccountingSystemUsed: '',
      eInvoicingServiceProvider: '',
      isPeppolIdAvailable: false,
      peppolIdEndpointDetails: '',
      updatedAt: null,
    },
    loadFn: supplierSectionService.getSectionA3,
    saveFn: supplierSectionService.saveSectionA3,
    onSuccessNext: () => setActiveSection('B'),
  });

  const countryCode = useWatch({ control, name: 'countryCode' });
  const isPeppol = useWatch({ control, name: 'isPeppolIdAvailable' });
  const electronicAddr = useWatch({ control, name: 'sellerElectronicAddress' });
  const sellerTrn = useWatch({ control, name: 'sellerTaxIdentifierTrn' });
  const [a1Trn, setA1Trn] = useState<string>('');

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const a1 = await supplierSectionService.getSectionA1();
        if (active && a1?.vatRegistrationNumber) {
          setA1Trn(a1.vatRegistrationNumber.trim());
        }
      } catch {
        // Ignore if Section A1 has not been loaded/saved yet
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const hasTrnMismatch =
    Boolean(a1Trn) &&
    Boolean(sellerTrn?.trim()) &&
    a1Trn.toUpperCase() !== sellerTrn!.trim().toUpperCase();

  const handleCopyLegalName = async () => {
    try {
      const a1 = await supplierSectionService.getSectionA1();
      if (a1?.legalName) {
        setValue('supplierLegalNameForEInvoicing', a1.legalName, { shouldDirty: true, shouldValidate: true });
      }
    } catch {
      // Ignored if unable to fetch
    }
  };

  return (
    <SectionCard
      code="A3"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="UAE e-Invoicing Information"
        lastSavedAt={info?.lastSavedAt ?? null}
        loading={loading}
        saving={saving}
        isDirty={isDirty}
        isLocked={isLocked}
        saveSuccess={saveSuccess}
        setSaveSuccess={setSaveSuccess}
        errorBanner={errorBanner}
        concurrencyError={concurrencyError}
        onReload={reload}
        onSave={handleSaveOnly}
        onSaveAndNext={handleSaveAndNext}
        errors={errors}
        serverWarnings={serverWarnings}
      >
        <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ mb: 2.5 }}>
          Certain e-Invoicing data elements may be mandatory only where the relevant condition or transaction type applies.
        </Alert>

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Seller Identity &amp; Peppol Directory Parameters
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 8 }}>
            <FormTextField
              control={control}
              name="supplierLegalNameForEInvoicing"
              label="Supplier Legal Name for e-Invoicing"
              required
              readOnly={isLocked}
              maxLength={250}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
            {!isLocked && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ContentCopyIcon />}
                onClick={() => void handleCopyLegalName()}
              >
                Copy from Legal Name
              </Button>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="sellerTaxIdentifierTrn"
              label="Seller Tax Identifier / TRN"
              readOnly={isLocked}
              maxLength={50}
              helperText="Prefilled from Section A1 TRN if registered (15 digits)"
            />
            {hasTrnMismatch && (
              <Chip
                icon={<WarningAmberIcon />}
                color="warning"
                size="small"
                variant="outlined"
                data-testid="trn-mismatch-warning-chip"
                label={`TRN mismatch with Section A1 (${a1Trn})`}
                sx={{ mt: 1 }}
              />
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="preferredEInvoicingContactEmail"
              label="Preferred e-Invoicing Contact Email"
              required
              readOnly={isLocked}
              maxLength={200}
              type="email"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="sellerElectronicAddress"
              label="Seller Electronic Address (e.g., Peppol Endpoint ID)"
              readOnly={isLocked}
              maxLength={200}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Collapse in={Boolean(electronicAddr)} unmountOnExit>
              <FormSelectField
                control={control}
                name="electronicAddressSchemeId"
                label="Electronic Address Scheme Identifier"
                required={Boolean(electronicAddr)}
                readOnly={isLocked}
                options={ELECTRONIC_ADDRESS_SCHEMES.map((s) => ({ value: s.value, label: s.label }))}
              />
            </Collapse>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Registration Identifier &amp; Jurisdiction
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="legalRegistrationIdentifier"
              label="Legal Registration Identifier"
              required
              readOnly={isLocked}
              maxLength={100}
              helperText="Commercial register or establishment identification"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="legalRegistrationIdentifierType"
              label="Legal Registration Identifier Type"
              required
              readOnly={isLocked}
              options={REGISTRATION_ID_TYPES.map((t) => ({ value: t.value, label: t.label }))}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="countryCode"
              label="Country Code (ISO Alpha-2)"
              required
              readOnly={isLocked}
              maxLength={10}
              helperText="Default is AE"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Collapse in={countryCode?.toUpperCase() === 'AE'} unmountOnExit>
              <FormSelectField
                control={control}
                name="emirateSubdivisionCode"
                label="Emirate / Country Subdivision Code"
                required={countryCode?.toUpperCase() === 'AE'}
                readOnly={isLocked}
                options={EMIRATES.map((e) => ({ value: e.code, label: `${e.code} - ${e.label}` }))}
              />
            </Collapse>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          ERP Systems &amp; Technical Readiness
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="erpAccountingSystemUsed"
              label="ERP / Accounting System Used"
              readOnly={isLocked}
              maxLength={150}
              helperText="e.g., SAP, Oracle, Microsoft Dynamics, QuickBooks, Tally"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="eInvoicingServiceProvider"
              label="e-Invoicing Service Provider"
              readOnly={isLocked}
              maxLength={200}
              helperText="Accredited Service Provider (ASP) if selected"
            />
          </Grid>
          <Grid size={12}>
            <FormYesNoField control={control} name="isPeppolIdAvailable" label="Peppol ID Available?" readOnly={isLocked} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Collapse in={isPeppol} unmountOnExit>
              <FormTextField
                control={control}
                name="peppolIdEndpointDetails"
                label="Peppol ID / Endpoint Details"
                required={isPeppol}
                readOnly={isLocked}
                maxLength={250}
                helperText="Peppol Participant Identifier"
              />
            </Collapse>
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
