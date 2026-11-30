import { Alert, Grid } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionFSchema, type SectionFFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormSelectField } from '../fields/FormFields';

const ENHANCED_OPTIONS = [
  { value: 'Yes', label: 'Yes' },
  { value: 'No', label: 'No' },
  { value: 'NotApplicable', label: 'Not Applicable' },
  { value: 'ToBeAssessedByRecipient', label: 'To Be Assessed by Recipient' },
];

export default function SectionF() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'F');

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
  } = useSectionForm<SectionFFormValues>({
    sectionCode: 'F',
    schema: sectionFSchema,
    defaultValues: {
      threshold375kMet: 'NotApplicable',
      uaeBankConfirmationAttached: 'NotApplicable',
      publicWebsiteAvailable: 'NotApplicable',
      clientReferencesAvailable: 'NotApplicable',
      publicInfoReviewed: 'ToBeAssessedByRecipient',
      adverseInfoIdentified: 'No',
      updatedAt: null,
    },
    loadFn: supplierSectionService.getSectionF,
    saveFn: supplierSectionService.saveSectionF,
    onSuccessNext: () => setActiveSection('G'),
  });

  return (
    <SectionCard
      code="F"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Enhanced Verification Information"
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
          Complete where supplier transactions meet or are expected to meet the enhanced verification threshold under FTA Decision No. 13 of 2026.
        </Alert>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="threshold375kMet"
              label="1. AED 375,000 threshold met / expected to be met"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="uaeBankConfirmationAttached"
              label="2. Written confirmation from an authorised UAE bank attached"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
              helperText="Selecting Yes requires uploading Item 9 in Section G"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="publicWebsiteAvailable"
              label="3. Public website / business profile available"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="clientReferencesAvailable"
              label="4. Client / customer references or recommendations available"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="publicInfoReviewed"
              label="5. Public or business information reviewed"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="adverseInfoIdentified"
              label="6. Any adverse information identified"
              required
              readOnly={isLocked}
              options={ENHANCED_OPTIONS}
            />
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
