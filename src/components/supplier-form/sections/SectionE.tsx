import { Divider, Grid, TextField, Typography } from '@mui/material';
import { Controller } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionESchema, type SectionEFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import { formatIbanGroups, normalizeSwift } from '../../../utils/validation';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FieldLabel, FormTextField, FormYesNoField } from '../fields/FormFields';

export default function SectionE() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'E');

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
  } = useSectionForm<SectionEFormValues>({
    sectionCode: 'E',
    schema: sectionESchema,
    defaultValues: {
      bankName: '',
      bankCountry: 'United Arab Emirates',
      accountHolderName: '',
      iban: '',
      accountNumber: '',
      swiftBic: '',
      currency: 'AED',
      belongsToSupplierForBusiness: true,
      updatedAt: null,
    },
    loadFn: async () => {
      const data = await supplierSectionService.getSectionE();
      return {
        ...data,
        iban: data.iban ? formatIbanGroups(data.iban) : '',
      };
    },
    saveFn: supplierSectionService.saveSectionE,
    onSuccessNext: () => setActiveSection('F'),
  });

  return (
    <SectionCard
      code="E"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Bank Information"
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
          Settlement Bank Account Details
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="bankName"
              label="Bank Name"
              required
              readOnly={isLocked}
              maxLength={200}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="bankCountry"
              label="Bank Country"
              required
              readOnly={isLocked}
              maxLength={100}
              helperText="e.g., United Arab Emirates, United Kingdom, India"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="accountHolderName"
              label="Account Holder Name"
              required
              readOnly={isLocked}
              maxLength={250}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Controller
              name="iban"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val.toUpperCase() === 'N/A' ? 'N/A' : formatIbanGroups(val));
                  }}
                  fullWidth
                  size="small"
                  label={<FieldLabel label="IBAN" required />}
                  error={Boolean(fieldState.error)}
                  helperText={
                    fieldState.error?.message ??
                    'UAE IBANs are 23 chars starting with AE (formatted in groups of 4). Enter N/A only if Account Number is provided.'
                  }
                  slotProps={{
                    htmlInput: { readOnly: isLocked, maxLength: 42 },
                  }}
                />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormTextField
              control={control}
              name="accountNumber"
              label="Account Number (where applicable)"
              readOnly={isLocked}
              maxLength={50}
              helperText="Required if IBAN is N/A"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Controller
              name="swiftBic"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(normalizeSwift(e.target.value))}
                  fullWidth
                  size="small"
                  label={<FieldLabel label="SWIFT / BIC" required />}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message ?? '8 or 11 characters (auto-uppercased)'}
                  slotProps={{
                    htmlInput: { readOnly: isLocked, maxLength: 11 },
                  }}
                />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormTextField
              control={control}
              name="currency"
              label="Currency (ISO 4217)"
              required
              readOnly={isLocked}
              maxLength={3}
              helperText="e.g., AED, USD, EUR"
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <FormYesNoField
          control={control}
          name="belongsToSupplierForBusiness"
          label="The bank account belongs to the supplier and is used for business transactions."
          required
          readOnly={isLocked}
        />
      </SectionFormLayout>
    </SectionCard>
  );
}
