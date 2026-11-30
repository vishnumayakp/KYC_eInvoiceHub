import { Collapse, Divider, Grid, Typography } from '@mui/material';
import { useWatch } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionA1Schema, type SectionA1FormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import { LEGAL_FORMS } from '../../../constants/referenceData';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormDateField, FormSelectField, FormTextField, FormYesNoField } from '../fields/FormFields';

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
    loadFn: supplierSectionService.getSectionA1,
    saveFn: supplierSectionService.saveSectionA1,
    onSuccessNext: () => setActiveSection('A2'),
  });

  const tradingDiffers = useWatch({ control, name: 'tradingNameDiffers' });
  const isVatRegistered = useWatch({ control, name: 'isVatRegistered' });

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
            <FormTextField control={control} name="legalName" label="Legal Name" required readOnly={isLocked} maxLength={250} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="legalForm"
              label="Legal Form"
              required
              readOnly={isLocked}
              options={LEGAL_FORMS.map((f) => ({ value: f, label: f }))}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormYesNoField
              control={control}
              name="tradingNameDiffers"
              label="Trading name differs from legal name?"
              readOnly={isLocked}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Collapse in={tradingDiffers} unmountOnExit>
              <FormTextField
                control={control}
                name="tradingName"
                label="Trading Name / DBA"
                required={tradingDiffers}
                readOnly={isLocked}
                maxLength={250}
                helperText="Provide the commercial trading name"
              />
            </Collapse>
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
            <FormTextField
              control={control}
              name="certificateOfIncorporationNumber"
              label="Certificate of Incorporation Number (where applicable)"
              readOnly={isLocked}
              maxLength={100}
              helperText="Optional for incorporated entities"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormDateField control={control} name="licenceIssueDate" label="Licence Issue Date" required readOnly={isLocked} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormDateField control={control} name="licenceExpiryDate" label="Licence Expiry Date" required readOnly={isLocked} />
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
              label="Corporate Tax Registration / TIN"
              required
              readOnly={isLocked}
              maxLength={100}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormYesNoField control={control} name="isVatRegistered" label="VAT Registered?" required readOnly={isLocked} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Collapse in={isVatRegistered} unmountOnExit>
              <FormTextField
                control={control}
                name="vatRegistrationNumber"
                label="VAT Registration Number / TRN"
                required={isVatRegistered}
                readOnly={isLocked}
                maxLength={50}
                helperText="UAE 15-digit Tax Registration Number"
              />
            </Collapse>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField control={control} name="website" label="Website URL" required readOnly={isLocked} maxLength={250} />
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
            <FormTextField control={control} name="generalEmailAddress" label="General Email Address" required readOnly={isLocked} maxLength={200} type="email" />
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
