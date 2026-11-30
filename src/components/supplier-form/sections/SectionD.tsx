import { Collapse, Divider, Grid, TextField, Typography } from '@mui/material';
import { Controller, useWatch } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionDSchema, type SectionDFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FieldLabel, FormSelectField, FormTextArea, FormTextField, FormYesNoField } from '../fields/FormFields';

const FREQUENCIES = [
  { value: 'Daily', label: 'Daily' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Bi-Weekly', label: 'Bi-Weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Annually', label: 'Annually' },
  { value: 'Per Order / Ad-Hoc', label: 'Per Order / Ad-Hoc' },
];

const COMMON_CURRENCIES = [
  { value: 'AED', label: 'AED - UAE Dirham' },
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'SAR', label: 'SAR - Saudi Riyal' },
  { value: 'QAR', label: 'QAR - Qatari Riyal' },
  { value: 'KWD', label: 'KWD - Kuwaiti Dinar' },
  { value: 'BHD', label: 'BHD - Bahraini Dinar' },
  { value: 'OMR', label: 'OMR - Omani Rial' },
  { value: 'INR', label: 'INR - Indian Rupee' },
];

export default function SectionD() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'D');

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
  } = useSectionForm<SectionDFormValues>({
    sectionCode: 'D',
    schema: sectionDSchema,
    defaultValues: {
      natureOfBusiness: '',
      mainProductsServices: '',
      mainBusinessActivities: '',
      expectedAnnualTransactionValue: 0,
      expectedTransactionFrequency: 'Monthly',
      currencyNormallyUsed: 'AED',
      mainCountriesOfOperation: 'United Arab Emirates',
      actsAsIntermediary: false,
      intermediaryCommercialReason: '',
      usesThirdPartyPaymentAccounts: false,
      thirdPartyPaymentExplanation: '',
      updatedAt: null,
    },
    loadFn: supplierSectionService.getSectionD,
    saveFn: supplierSectionService.saveSectionD,
    onSuccessNext: () => setActiveSection('E'),
  });

  const actsAsIntermediary = useWatch({ control, name: 'actsAsIntermediary' });
  const usesThirdParty = useWatch({ control, name: 'usesThirdPartyPaymentAccounts' });

  return (
    <SectionCard
      code="D"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Business & Transaction Profile"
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
          Business Operations &amp; Offerings
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="natureOfBusiness"
              label="Nature of Business"
              required
              readOnly={isLocked}
              maxLength={500}
              helperText="e.g., Manufacturer, Wholesale Distributor, Importer, Service Provider"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField
              control={control}
              name="mainCountriesOfOperation"
              label="Main Countries of Operation"
              required
              readOnly={isLocked}
              maxLength={300}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextArea
              control={control}
              name="mainProductsServices"
              label="Main Products / Services"
              required
              readOnly={isLocked}
              rows={2}
              maxLength={500}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextArea
              control={control}
              name="mainBusinessActivities"
              label="Main Business Activities"
              required
              readOnly={isLocked}
              rows={2}
              maxLength={500}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Transaction Volume &amp; Currency
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Controller
              name="expectedAnnualTransactionValue"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  value={field.value ?? 0}
                  onChange={(e) => {
                    const raw = e.target.value;
                    field.onChange(raw === '' ? 0 : Number(raw));
                  }}
                  type="number"
                  size="small"
                  fullWidth
                  label={<FieldLabel label="Expected Annual Transaction Value" required />}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message ?? 'Non-negative amount (up to 2 decimals)'}
                  slotProps={{
                    htmlInput: { min: 0, step: '0.01', readOnly: isLocked },
                  }}
                />
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormSelectField
              control={control}
              name="expectedTransactionFrequency"
              label="Expected Transaction Frequency"
              required
              readOnly={isLocked}
              options={FREQUENCIES}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormSelectField
              control={control}
              name="currencyNormallyUsed"
              label="Currency Normally Used (ISO 4217)"
              required
              readOnly={isLocked}
              options={COMMON_CURRENCIES}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Intermediary &amp; Third-Party Payment Declarations
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormYesNoField
              control={control}
              name="actsAsIntermediary"
              label="Does the supplier act as an intermediary?"
              required
              readOnly={isLocked}
            />
            <Collapse in={Boolean(actsAsIntermediary)} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="intermediaryCommercialReason"
                label="If intermediary: commercial reason"
                required={Boolean(actsAsIntermediary)}
                readOnly={isLocked}
                maxLength={1000}
              />
            </Collapse>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormYesNoField
              control={control}
              name="usesThirdPartyPaymentAccounts"
              label="Does the supplier use third-party payment accounts?"
              required
              readOnly={isLocked}
            />
            <Collapse in={Boolean(usesThirdParty)} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="thirdPartyPaymentExplanation"
                label="If third-party payment account: explanation (also upload supporting doc in Section G Item 11)"
                required={Boolean(usesThirdParty)}
                readOnly={isLocked}
                maxLength={1000}
              />
            </Collapse>
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
