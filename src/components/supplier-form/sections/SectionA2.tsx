import { useEffect } from 'react';
import { Divider, Grid, Typography } from '@mui/material';
import { useWatch } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionA2Schema, type SectionA2FormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import { EMIRATES } from '../../../constants/referenceData';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormSelectField, FormTextArea, FormTextField, FormYesNoField } from '../fields/FormFields';

export default function SectionA2() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'A2');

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
  } = useSectionForm<SectionA2FormValues>({
    sectionCode: 'A2',
    schema: sectionA2Schema,
    defaultValues: {
      isActualSameAsRegistered: true,
      registeredAddress: '',
      actualPlaceOfBusiness: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      emirateStateProvince: 'Dubai',
      country: 'United Arab Emirates',
      postalCode: '',
      poBox: '',
      updatedAt: null,
    },
    loadFn: supplierSectionService.getSectionA2,
    saveFn: supplierSectionService.saveSectionA2,
    onSuccessNext: () => setActiveSection('A3'),
  });

  const isSame = useWatch({ control, name: 'isActualSameAsRegistered' });
  const regAddress = useWatch({ control, name: 'registeredAddress' });

  // Mirror registered address to actual place of business when Yes
  useEffect(() => {
    if (isSame && regAddress) {
      setValue('actualPlaceOfBusiness', regAddress);
    }
  }, [isSame, regAddress, setValue]);

  return (
    <SectionCard
      code="A2"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Registered and Business Address"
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
        <Grid container spacing={2}>
          <Grid size={12}>
            <FormYesNoField
              control={control}
              name="isActualSameAsRegistered"
              label="Is the actual place of business the same as the registered address?"
              required
              readOnly={isLocked}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextArea
              control={control}
              name="registeredAddress"
              label="Registered Address"
              required
              readOnly={isLocked}
              maxLength={500}
              rows={3}
              helperText="Full official registered address"
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextArea
              control={control}
              name="actualPlaceOfBusiness"
              label="Actual Place of Business"
              required={!isSame}
              readOnly={isSame || isLocked}
              maxLength={500}
              rows={3}
              helperText={isSame ? 'Mirrored from Registered Address' : 'Operating premises address'}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Detailed Location Breakdown
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField control={control} name="addressLine1" label="Address Line 1" required readOnly={isLocked} maxLength={250} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField control={control} name="addressLine2" label="Address Line 2 (Building / Suite / Floor)" readOnly={isLocked} maxLength={250} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField control={control} name="city" label="City" required readOnly={isLocked} maxLength={100} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormSelectField
              control={control}
              name="emirateStateProvince"
              label="Emirate / State / Province"
              required
              readOnly={isLocked}
              options={EMIRATES.map((e) => ({ value: e.value, label: e.label }))}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormTextField control={control} name="country" label="Country" required readOnly={isLocked} maxLength={100} />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormTextField control={control} name="postalCode" label="Postal Code" readOnly={isLocked} maxLength={20} />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormTextField control={control} name="poBox" label="PO Box" readOnly={isLocked} maxLength={20} />
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
