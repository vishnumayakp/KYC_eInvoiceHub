import { Alert, Collapse, Divider, Grid } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useWatch } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionCSchema, type SectionCFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormTextArea, FormYesNoField } from '../fields/FormFields';

export default function SectionC() {
  const { sections, setActiveSection } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'C');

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
  } = useSectionForm<SectionCFormValues>({
    sectionCode: 'C',
    schema: sectionCSchema,
    defaultValues: {
      isActualPlaceCompatible: true,
      actualPlaceCompatibleDetails: '',
      canBeVerified: true,
      canBeVerifiedDetails: '',
      changedAddressMoreThanTwice: false,
      changedAddressDetails: '',
      changedKeyEmployeesMoreThanTwice: false,
      changedKeyEmployeesDetails: '',
      disproportionateTransactions: false,
      disproportionateTransactionsDetails: '',
      commercialExplanation: '',
      updatedAt: null,
    },
    loadFn: supplierSectionService.getSectionC,
    saveFn: supplierSectionService.saveSectionC,
    onSuccessNext: () => setActiveSection('D'),
  });

  const q1 = useWatch({ control, name: 'isActualPlaceCompatible' });
  const q2 = useWatch({ control, name: 'canBeVerified' });
  const q3 = useWatch({ control, name: 'changedAddressMoreThanTwice' });
  const q4 = useWatch({ control, name: 'changedKeyEmployeesMoreThanTwice' });
  const q5 = useWatch({ control, name: 'disproportionateTransactions' });

  const hasRiskTrigger = !q1 || !q2 || Boolean(q3) || Boolean(q4) || Boolean(q5);

  return (
    <SectionCard
      code="C"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Business Premises & Risk Information"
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
        <Alert severity="info" sx={{ mb: 2.5 }}>
          Where any risk indicator below is triggered (No on Questions 1–2, or Yes on Questions 3–5), provide details and a commercial explanation.
        </Alert>

        <Grid container spacing={2.5}>
          {/* Question 1 */}
          <Grid size={{ xs: 12 }}>
            <FormYesNoField
              control={control}
              name="isActualPlaceCompatible"
              label="1. Supplier has an actual place of business compatible with its activities."
              required
              readOnly={isLocked}
            />
            <Collapse in={!q1} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="actualPlaceCompatibleDetails"
                label="Details (Question 1)"
                required={!q1}
                readOnly={isLocked}
                maxLength={500}
              />
            </Collapse>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* Question 2 */}
          <Grid size={{ xs: 12 }}>
            <FormYesNoField
              control={control}
              name="canBeVerified"
              label="2. Address / premises can be verified electronically or by field visit."
              required
              readOnly={isLocked}
            />
            <Collapse in={!q2} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="canBeVerifiedDetails"
                label="Details (Question 2)"
                required={!q2}
                readOnly={isLocked}
                maxLength={500}
              />
            </Collapse>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* Question 3 */}
          <Grid size={{ xs: 12 }}>
            <FormYesNoField
              control={control}
              name="changedAddressMoreThanTwice"
              label="3. Supplier has changed its address more than twice in the previous 12 months."
              required
              readOnly={isLocked}
            />
            <Collapse in={Boolean(q3)} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="changedAddressDetails"
                label="Details (Question 3)"
                required={Boolean(q3)}
                readOnly={isLocked}
                maxLength={500}
              />
            </Collapse>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* Question 4 */}
          <Grid size={{ xs: 12 }}>
            <FormYesNoField
              control={control}
              name="changedKeyEmployeesMoreThanTwice"
              label="4. Supplier has changed key employees or key contact persons more than twice in the previous 12 months."
              required
              readOnly={isLocked}
            />
            <Collapse in={Boolean(q4)} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="changedKeyEmployeesDetails"
                label="Details (Question 4)"
                required={Boolean(q4)}
                readOnly={isLocked}
                maxLength={500}
              />
            </Collapse>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          {/* Question 5 */}
          <Grid size={{ xs: 12 }}>
            <FormYesNoField
              control={control}
              name="disproportionateTransactions"
              label="5. Supplier has undertaken transactions disproportionate or unexpected in volume, value, or nature compared with its business size or history."
              required
              readOnly={isLocked}
            />
            <Collapse in={Boolean(q5)} unmountOnExit sx={{ mt: 1.5 }}>
              <FormTextArea
                control={control}
                name="disproportionateTransactionsDetails"
                label="Details (Question 5)"
                required={Boolean(q5)}
                readOnly={isLocked}
                maxLength={500}
              />
            </Collapse>
          </Grid>

          {/* Commercial Explanation */}
          <Grid size={{ xs: 12 }}>
            <Collapse in={hasRiskTrigger} unmountOnExit>
              <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2 }}>
                One or more risk indicators were triggered. A commercial explanation is required below.
              </Alert>
              <FormTextArea
                control={control}
                name="commercialExplanation"
                label="6. Commercial Explanation / Supporting Details"
                required={hasRiskTrigger}
                readOnly={isLocked}
                rows={4}
                maxLength={1000}
              />
            </Collapse>
          </Grid>
        </Grid>
      </SectionFormLayout>
    </SectionCard>
  );
}
