import { Box, Card, CardContent, Chip, Grid, Typography } from '@mui/material';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionBSchema, type SectionBFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormTextField } from '../fields/FormFields';

const REPRESENTATIVE_ROLES = [
  { roleType: 'CompanyHeadCeo', label: '1. Authorized Company Head / CEO of the Company', isMandatory: true, emailOnly: false },
  { roleType: 'SalesManager', label: '2. Sales Manager', isMandatory: true, emailOnly: false },
  { roleType: 'SalesSupervisor', label: '3. Sales Supervisor', isMandatory: true, emailOnly: false },
  { roleType: 'SalesMan', label: '4. Sales Man', isMandatory: true, emailOnly: false },
  { roleType: 'PoPurchase', label: '5. PO & Purchase', isMandatory: false, emailOnly: true },
  { roleType: 'AccountsDepartment', label: '6. Accounts Department', isMandatory: false, emailOnly: true },
];

export default function SectionB() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'B');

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
  } = useSectionForm<SectionBFormValues>({
    sectionCode: 'B',
    schema: sectionBSchema,
    defaultValues: {
      representatives: REPRESENTATIVE_ROLES.map((r) => ({
        roleType: r.roleType,
        name: '',
        email: '',
        phone: '',
        isMandatory: r.isMandatory,
      })),
      updatedAt: null,
    },
    loadFn: async () => {
      const data = await supplierSectionService.getSectionB();
      // Ensure all 6 standard roles are present in order
      const byRole = new Map((data.representatives ?? []).map((r) => [r.roleType, r]));
      return {
        ...data,
        representatives: REPRESENTATIVE_ROLES.map((def) => {
          const existing = byRole.get(def.roleType);
          return {
            id: existing?.id ?? null,
            roleType: def.roleType,
            name: existing?.name ?? '',
            email: existing?.email ?? '',
            phone: existing?.phone ?? '',
            isMandatory: def.isMandatory,
          };
        }),
      };
    },
    saveFn: supplierSectionService.saveSectionB,
    onSuccessNext: () => setActiveSection('C'),
  });

  return (
    <SectionCard
      code="B"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Authorised Representative Information"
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
        <Grid container spacing={2.5}>
          {REPRESENTATIVE_ROLES.map((role, index) => (
            <Grid key={role.roleType} size={{ xs: 12 }}>
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {role.label}
                    </Typography>
                    <Chip
                      size="small"
                      label={role.isMandatory ? 'MANDATORY' : 'OPTIONAL'}
                      color={role.isMandatory ? 'primary' : 'default'}
                      variant={role.isMandatory ? 'filled' : 'outlined'}
                    />
                  </Box>
                  <Grid container spacing={2}>
                    {!role.emailOnly && (
                      <Grid size={{ xs: 12, md: 4 }}>
                        <FormTextField
                          control={control}
                          name={`representatives.${index}.name`}
                          label="Full Name"
                          required={role.isMandatory}
                          readOnly={isLocked}
                          maxLength={200}
                        />
                      </Grid>
                    )}
                    <Grid size={{ xs: 12, md: role.emailOnly ? 6 : 4 }}>
                      <FormTextField
                        control={control}
                        name={`representatives.${index}.email`}
                        label="Email Address"
                        type="email"
                        required={role.isMandatory}
                        readOnly={isLocked}
                        maxLength={200}
                      />
                    </Grid>
                    {!role.emailOnly && (
                      <Grid size={{ xs: 12, md: 4 }}>
                        <FormTextField
                          control={control}
                          name={`representatives.${index}.phone`}
                          label="Phone / Mobile Number"
                          type="tel"
                          required={role.isMandatory}
                          readOnly={isLocked}
                          maxLength={20}
                          helperText="e.g. +971 50 123 4567"
                        />
                      </Grid>
                    )}
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
