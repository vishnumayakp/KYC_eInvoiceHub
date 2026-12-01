import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import { useAuth } from '../../../context/AuthContext';
import { AdminApiError, type SectionIData, type TriStateValue } from '../../../types/adminReview';

interface SectionIFormTabProps {
  sectionI: SectionIData;
  isReadOnly: boolean;
  canEdit: boolean;
  staleVersionMessage: string | null;
  onReloadLatest: () => Promise<void>;
  onSave: (dto: SectionIData) => Promise<SectionIData>;
  onDirtyChange: (dirty: boolean) => void;
  onSavedToast: (message: string) => void;
}

function toDateInput(iso: string | null): string {
  if (!iso) return '';
  return iso.split('T')[0];
}

export default function SectionIFormTab({
  sectionI,
  isReadOnly,
  canEdit,
  staleVersionMessage,
  onReloadLatest,
  onSave,
  onDirtyChange,
  onSavedToast,
}: SectionIFormTabProps) {
  const { username } = useAuth();
  const [form, setForm] = useState<SectionIData>(() => ({
    ...sectionI,
    preparedBy: sectionI.preparedBy || username || '',
    date: toDateInput(sectionI.date),
    nextReviewDate: toDateInput(sectionI.nextReviewDate),
  }));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      ...sectionI,
      preparedBy: sectionI.preparedBy || username || '',
      date: toDateInput(sectionI.date),
      nextReviewDate: toDateInput(sectionI.nextReviewDate),
    });
    setDirty(false);
    onDirtyChange(false);
    setFieldErrors({});
    setErrorBanner(null);
  }, [sectionI, username, onDirtyChange]);

  const disabled = isReadOnly || !canEdit || saving;

  const updateField = <K extends keyof SectionIData>(key: K, value: SectionIData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    onDirtyChange(true);
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Count completed checks out of 9 verification checklist items
  const completedChecks = [
    form.standardVerificationCompleted,
    form.tradeLicenceVerified,
    form.trnVerified !== 'NA',
    form.addressVerified,
    form.authorisedRepresentativeVerified,
    form.bankDetailsVerified,
    form.supportingDocumentsComplete,
    form.publicSourceReviewCompleted !== 'NA',
    !form.enhancedVerificationRequired || form.publicSourceReviewCompleted === 'Yes',
  ].filter(Boolean).length;

  const validateClient = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (form.additionalInformationRequired && !form.additionalInformationDetails?.trim()) {
      errs.additionalInformationDetails =
        'Additional Information Details are required when Additional Information Required is Yes.';
    }
    if (form.supplierApproved && !form.approvedBy?.trim()) {
      errs.approvedBy = 'Approved By is required when Supplier Approved is Yes.';
    }
    if (form.date && form.nextReviewDate && new Date(form.nextReviewDate) <= new Date(form.date)) {
      errs.nextReviewDate = 'Next Review Date must be after Date.';
    }
    return errs;
  };

  const handleSave = async () => {
    const errs = validateClient();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorBanner('Please fix the highlighted Section I validation errors.');
      return;
    }

    setSaving(true);
    setErrorBanner(null);
    setFieldErrors({});
    try {
      await onSave({
        ...form,
        date: form.date || null,
        nextReviewDate: form.nextReviewDate || null,
      });
      setDirty(false);
      onDirtyChange(false);
      onSavedToast('Section I saved successfully.');
    } catch (err: unknown) {
      if (err instanceof AdminApiError) {
        if (err.errors) {
          const flat: Record<string, string> = {};
          for (const [k, msgs] of Object.entries(err.errors)) {
            flat[k] = msgs[0] ?? 'Invalid value';
          }
          setFieldErrors(flat);
        }
        setErrorBanner(err.message);
      } else {
        setErrorBanner('Failed to save Section I.');
      }
    } finally {
      setSaving(false);
    }
  };

  const renderYesNoRow = (label: string, key: keyof SectionIData, value: boolean) => (
    <Box
      key={key}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={value ? 'Yes' : 'No'}
        disabled={disabled}
        onChange={(_, val: string | null) => {
          if (val !== null) updateField(key, (val === 'Yes') as SectionIData[typeof key]);
        }}
        aria-label={label}
      >
        <ToggleButton value="Yes" color="success" sx={{ px: 2 }}>
          Yes
        </ToggleButton>
        <ToggleButton value="No" color="error" sx={{ px: 2 }}>
          No
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );

  const renderTriStateRow = (label: string, key: 'trnVerified' | 'publicSourceReviewCompleted', value: TriStateValue) => (
    <Box
      key={key}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {label}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={value}
        disabled={disabled}
        onChange={(_, val: TriStateValue | null) => {
          if (val !== null) updateField(key, val);
        }}
        aria-label={label}
      >
        <ToggleButton value="Yes" color="success" sx={{ px: 1.75 }}>
          Yes
        </ToggleButton>
        <ToggleButton value="No" color="error" sx={{ px: 1.75 }}>
          No
        </ToggleButton>
        <ToggleButton value="NA" sx={{ px: 1.75 }}>
          N/A
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );

  const lastSavedText = sectionI.updatedAt
    ? `Last saved${sectionI.lastSavedByAdmin ? ` by ${sectionI.lastSavedByAdmin}` : ''} at ${new Date(sectionI.updatedAt).toLocaleString()}`
    : 'Not saved yet';

  return (
    <Stack spacing={3} data-testid="section-i-tab">
      {isReadOnly && (
        <Alert severity="info" icon={<LockOutlinedIcon />} data-testid="section-i-readonly-alert">
          This review is closed (Approved or Rejected). Section I is read-only.
        </Alert>
      )}

      {staleVersionMessage && (
        <Alert
          severity="warning"
          data-testid="section-i-stale-alert"
          action={
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void onReloadLatest()}>
              Reload latest
            </Button>
          }
        >
          {staleVersionMessage}
        </Alert>
      )}

      {errorBanner && !staleVersionMessage && (
        <Alert severity="error" data-testid="section-i-error-alert">
          {errorBanner}
        </Alert>
      )}

      {/* Card 1: Supplier Verification Checklist */}
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Supplier Verification Checklist
            </Typography>
            <Chip
              label={`${completedChecks} of 9 checks done`}
              color={completedChecks === 9 ? 'success' : 'primary'}
              size="small"
              variant="outlined"
              data-testid="section-i-checks-count"
              sx={{ fontWeight: 700 }}
            />
          </Box>

          <Box sx={{ mb: 2 }}>
            <TextField
              label="Supplier Category"
              size="small"
              fullWidth
              value={form.supplierCategory ?? ''}
              onChange={(e) => updateField('supplierCategory', e.target.value)}
              disabled={disabled}
              placeholder="e.g. FMCG, Fresh Produce, Logistics, Services"
            />
          </Box>

          {renderYesNoRow('Standard Verification Completed', 'standardVerificationCompleted', form.standardVerificationCompleted)}
          {renderYesNoRow('Enhanced Verification Required', 'enhancedVerificationRequired', form.enhancedVerificationRequired)}
          {renderYesNoRow('Trade Licence Verified', 'tradeLicenceVerified', form.tradeLicenceVerified)}
          {renderTriStateRow('TRN Verified', 'trnVerified', form.trnVerified)}
          {renderYesNoRow('Address Verified', 'addressVerified', form.addressVerified)}
          {renderYesNoRow('Authorised Representative Verified', 'authorisedRepresentativeVerified', form.authorisedRepresentativeVerified)}
          {renderYesNoRow('Bank Details Verified', 'bankDetailsVerified', form.bankDetailsVerified)}
          {renderYesNoRow('Supporting Documents Complete', 'supportingDocumentsComplete', form.supportingDocumentsComplete)}
          {renderTriStateRow('Public Source Review Completed', 'publicSourceReviewCompleted', form.publicSourceReviewCompleted)}
        </CardContent>
      </Card>

      {/* Card 2: Internal Review & Approval */}
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
            Internal Review &amp; Approval
          </Typography>

          <Box sx={{ mb: 2.5 }}>
            {renderYesNoRow('Supplier Approved', 'supplierApproved', form.supplierApproved)}
            {renderYesNoRow('Additional Information Required', 'additionalInformationRequired', form.additionalInformationRequired)}
            {renderYesNoRow('Referred for Tax / Compliance Review', 'referredForTaxComplianceReview', form.referredForTaxComplianceReview)}
          </Box>

          {form.additionalInformationRequired && (
            <Box sx={{ mb: 2.5 }}>
              <TextField
                label="Additional Information Details"
                multiline
                minRows={3}
                fullWidth
                required
                value={form.additionalInformationDetails ?? ''}
                onChange={(e) => updateField('additionalInformationDetails', e.target.value)}
                disabled={disabled}
                error={Boolean(fieldErrors.additionalInformationDetails)}
                helperText={fieldErrors.additionalInformationDetails}
                data-testid="section-i-additional-info-details"
              />
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Prepared By"
                size="small"
                fullWidth
                value={form.preparedBy ?? ''}
                onChange={(e) => updateField('preparedBy', e.target.value)}
                disabled={disabled}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Reviewed By"
                size="small"
                fullWidth
                value={form.reviewedBy ?? ''}
                onChange={(e) => updateField('reviewedBy', e.target.value)}
                disabled={disabled}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Approved By"
                size="small"
                fullWidth
                required={form.supplierApproved}
                value={form.approvedBy ?? ''}
                onChange={(e) => updateField('approvedBy', e.target.value)}
                disabled={disabled}
                error={Boolean(fieldErrors.approvedBy)}
                helperText={fieldErrors.approvedBy}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Date"
                type="date"
                size="small"
                fullWidth
                value={form.date ?? ''}
                onChange={(e) => updateField('date', e.target.value)}
                disabled={disabled}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Next Review Date"
                type="date"
                size="small"
                fullWidth
                value={form.nextReviewDate ?? ''}
                onChange={(e) => updateField('nextReviewDate', e.target.value)}
                disabled={disabled}
                slotProps={{ inputLabel: { shrink: true } }}
                error={Boolean(fieldErrors.nextReviewDate)}
                helperText={fieldErrors.nextReviewDate}
              />
            </Grid>
          </Grid>

          <Box
            sx={{
              mt: 3,
              pt: 2,
              borderTop: 1,
              borderColor: 'divider',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {lastSavedText}
              </Typography>
              {dirty && !isReadOnly && (
                <Typography variant="caption" color="warning.main" sx={{ fontWeight: 700 }}>
                  • Unsaved changes
                </Typography>
              )}
            </Box>

            {!isReadOnly && canEdit && (
              <Button
                variant="contained"
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                onClick={() => void handleSave()}
                disabled={saving}
                data-testid="save-section-i-btn"
              >
                {saving ? 'Saving...' : 'Save Section I'}
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
