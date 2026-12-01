import { Divider, Grid, Typography } from '@mui/material';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionA1Schema, type SectionA1FormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormDateField, FormTextField } from '../fields/FormFields';

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  return iso.includes('T') ? iso.split('T')[0] : iso;
}

export default function SectionA1() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'A1');

  const {
    form: { control },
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
  } = useSectionForm<SectionA1FormValues>({
    sectionCode: 'A1',
    schema: sectionA1Schema,
    defaultValues: {
      legalName: '',
      tradingNameDiffers: false,
      tradingName: '',
      legalForm: '',
      countryOfIncorporation: 'United Arab Emirates',
      tradeLicenceNumber: '',
      licenceIssuingAuthority: '',
      licenceIssueDate: '',
      licenceExpiryDate: '',
      certificateOfIncorporationNumber: '',
      corporateTaxNumber: '',
      isVatRegistered: false,
      vatRegistrationNumber: '',
      website: '',
      mainTelephoneNumber: '',
      generalEmailAddress: '',
      updatedAt: null,
    },
    loadFn: async () => {
      const data = await supplierSectionService.getSectionA1();
      return {
        ...data,
        licenceIssueDate: toDateInputValue(data.licenceIssueDate),
        licenceExpiryDate: toDateInputValue(data.licenceExpiryDate),
      };
    },
    saveFn: async (data) => {
      const hasTradingName = Boolean(data.tradingName?.trim());
      const hasVatTrn = Boolean(data.vatRegistrationNumber?.trim());
      const saved = await supplierSectionService.saveSectionA1({
        ...data,
        tradingNameDiffers: hasTradingName,
        isVatRegistered: hasVatTrn,
      });
      return {
        ...saved,
        licenceIssueDate: toDateInputValue(saved.licenceIssueDate),
        licenceExpiryDate: toDateInputValue(saved.licenceExpiryDate),
      };
    },
    onSuccessNext: () => setActiveSection('A2'),
  });

  return (
    <SectionCard
      code="A1"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Supplier Legal Information"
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
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Entity Identification &amp; Licensing
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="legalName"
              label="Legal Name"
              required
              readOnly={isLocked}
              maxLength={250}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="tradingName"
              label="Trading Name (Conditional)"
              readOnly={isLocked}
              maxLength={250}
              helperText="Complete if trading name differs from Legal Name"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="legalForm"
              label="Legal Form"
              required
              readOnly={isLocked}
              maxLength={100}
              helperText="e.g., LLC, Sole Proprietorship, Free Zone Company (FZ-LLC)"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="countryOfIncorporation"
              label="Country of Incorporation"
              required
              readOnly={isLocked}
              maxLength={100}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="tradeLicenceNumber"
              label="Trade / Commercial Licence Number"
              required
              readOnly={isLocked}
              maxLength={100}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="licenceIssuingAuthority"
              label="Licence Issuing Authority"
              required
              readOnly={isLocked}
              maxLength={200}
              helperText="e.g., Dubai Economy & Tourism (DET), Abu Dhabi DED"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormDateField
              control={control}
              name="licenceIssueDate"
              label="Licence Issue Date"
              required
              readOnly={isLocked}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormDateField
              control={control}
              name="licenceExpiryDate"
              label="Licence Expiry Date"
              required
              readOnly={isLocked}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="certificateOfIncorporationNumber"
              label="Certificate of Incorporation Number, where applicable"
              readOnly={isLocked}
              maxLength={100}
              helperText="Conditional — complete where applicable"
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Tax Registration &amp; Online Presence
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="corporateTaxNumber"
              label="Corporate Tax Registration / Tax Identification Number"
              required
              readOnly={isLocked}
              maxLength={100}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="vatRegistrationNumber"
              label="VAT Registration Number / TRN, where applicable"
              readOnly={isLocked}
              maxLength={50}
              helperText="Mandatory where applicable (UAE 15-digit Tax Registration Number)"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="website"
              label="Website"
              required
              readOnly={isLocked}
              maxLength={250}
              helperText="e.g., https://www.company.ae"
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          General Company Contacts
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="mainTelephoneNumber"
              label="Main Telephone Number"
              required
              readOnly={isLocked}
              maxLength={30}
              helperText="International format, e.g. +971 4 123 4567 (7–20 chars)"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="generalEmailAddress"
              label="General Email Address"
              required
              readOnly={isLocked}
              maxLength={200}
              type="email"
            />
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
