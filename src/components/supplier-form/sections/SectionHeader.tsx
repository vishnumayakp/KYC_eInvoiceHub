import { Grid } from '@mui/material';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { headerSectionSchema, type HeaderSectionFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormTextField } from '../fields/FormFields';

export default function SectionHeader() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'HEADER');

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
  } = useSectionForm<HeaderSectionFormValues>({
    sectionCode: 'HEADER',
    schema: headerSectionSchema,
    defaultValues: {
      supplierName: '',
      recipientCustomer: 'Safari Hypermarket LLC',
      supplierReferenceCode: '',
      dateSubmitted: null,
      updatedAt: null,
    },
    loadFn: supplierSectionService.getHeader,
    saveFn: supplierSectionService.saveHeader,
    onSuccessNext: () => setActiveSection('A1'),
  });

  return (
    <SectionCard
      code="HEADER"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Initial Information"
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
      >
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="supplierName"
              label="Supplier Name"
              required
              readOnly={isLocked}
              maxLength={200}
              helperText="Top-level supplier display name"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="recipientCustomer"
              label="Recipient / Customer"
              readOnly
              helperText="Recipient company (Locked to Safari Hypermarket LLC)"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="supplierReferenceCode"
              label="Supplier Reference / Vendor Code (if known)"
              readOnly={isLocked}
              maxLength={100}
              helperText="Assigned vendor reference or internal supplier code"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="dateSubmitted"
              label="Date Submitted"
              readOnly
              helperText="Auto-populated upon final submission in Phase 10"
            />
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
