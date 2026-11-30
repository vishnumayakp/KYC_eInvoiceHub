import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DeleteIcon from '@mui/icons-material/Delete';
import { Controller } from 'react-hook-form';
import { useSectionForm } from '../../../hooks/useSectionForm';
import { sectionHSchema, type SectionHFormValues } from '../../../types/sections/sectionA';
import { supplierSectionService } from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';
import SectionFormLayout from '../SectionFormLayout';
import { FormDateField, FormTextField } from '../fields/FormFields';

function todayIsoDate(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export default function SectionH() {
  const { sections, form: globalForm, refresh: refreshGlobalForm } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'H');

  const [hasSignature, setHasSignature] = useState<boolean>(Boolean(globalForm?.data?.declaration?.hasSignature));
  const [hasStamp, setHasStamp] = useState<boolean>(Boolean(globalForm?.data?.declaration?.hasCompanyStamp));
  const [uploadingAsset, setUploadingAsset] = useState<'sig' | 'stamp' | null>(null);
  const [assetError, setAssetError] = useState<string | null>(null);

  useEffect(() => {
    if (globalForm?.data?.declaration) {
      setHasSignature(Boolean(globalForm.data.declaration.hasSignature));
      setHasStamp(Boolean(globalForm.data.declaration.hasCompanyStamp));
    }
  }, [globalForm]);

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
    errors,
    isDirty,
    isLocked,
    serverWarnings,
  } = useSectionForm<SectionHFormValues>({
    sectionCode: 'H',
    schema: sectionHSchema,
    defaultValues: {
      confirmTrueAccurate: false,
      undertakeNotifyChanges: false,
      understandComplianceUse: false,
      authorisedSignatoryName: '',
      designation: '',
      declarationDate: todayIsoDate(),
      updatedAt: null,
    },
    loadFn: async () => {
      const data = await supplierSectionService.getSectionH();
      return {
        ...data,
        declarationDate: data.declarationDate ? data.declarationDate.split('T')[0] : todayIsoDate(),
      };
    },
    saveFn: supplierSectionService.saveSectionH,
  });

  const handleUploadSignature = async (file: File) => {
    if (isLocked) return;
    setUploadingAsset('sig');
    setAssetError(null);
    try {
      await supplierSectionService.uploadSignatureFile(file);
      setHasSignature(true);
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to upload signature. Please use PNG or JPG under 5 MB.');
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleDeleteSignature = async () => {
    if (isLocked) return;
    setAssetError(null);
    try {
      await supplierSectionService.deleteSignature();
      setHasSignature(false);
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to delete signature.');
    }
  };

  const handleUploadStamp = async (file: File) => {
    if (isLocked) return;
    setUploadingAsset('stamp');
    setAssetError(null);
    try {
      await supplierSectionService.uploadCompanyStamp(file);
      setHasStamp(true);
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to upload company stamp. Please use PNG, JPG or PDF under 5 MB.');
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleDeleteStamp = async () => {
    if (isLocked) return;
    setAssetError(null);
    try {
      await supplierSectionService.deleteCompanyStamp();
      setHasStamp(false);
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to delete company stamp.');
    }
  };

  return (
    <SectionCard
      code="H"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
    >
      <SectionFormLayout
        title="Supplier Declaration & Consent"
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
        errors={errors}
        serverWarnings={serverWarnings}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Mandatory Acknowledgements
        </Typography>

        <Stack spacing={1.5} sx={{ mb: 3 }}>
          <Controller
            name="confirmTrueAccurate"
            control={control}
            render={({ field, fieldState }) => (
              <FormControl error={Boolean(fieldState.error)}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={isLocked}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      1. We confirm that the information and documents provided in this form are true, accurate, complete, and current to the best of our knowledge. *
                    </Typography>
                  }
                />
                {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
              </FormControl>
            )}
          />

          <Controller
            name="undertakeNotifyChanges"
            control={control}
            render={({ field, fieldState }) => (
              <FormControl error={Boolean(fieldState.error)}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={isLocked}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      2. We undertake to notify the recipient of any material change to our legal status, tax registration, business address, authorised representatives, banking details, or other information provided in this form. *
                    </Typography>
                  }
                />
                {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
              </FormControl>
            )}
          />

          <Controller
            name="understandComplianceUse"
            control={control}
            render={({ field, fieldState }) => (
              <FormControl error={Boolean(fieldState.error)}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={isLocked}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      3. We understand that the information may be used for supplier onboarding, VAT compliance, supplier verification, e-Invoicing readiness, internal controls, and regulatory compliance. *
                    </Typography>
                  }
                />
                {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
              </FormControl>
            )}
          />
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Authorised Signatory Details
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormTextField
              control={control}
              name="authorisedSignatoryName"
              label="Authorised Signatory Name"
              required
              readOnly={isLocked}
              maxLength={200}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormTextField
              control={control}
              name="designation"
              label="Designation / Title"
              required
              readOnly={isLocked}
              maxLength={150}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormDateField
              control={control}
              name="declarationDate"
              label="Declaration Date"
              required
              readOnly={isLocked}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: 'primary.main' }}>
          Signature &amp; Company Stamp
        </Typography>

        {assetError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setAssetError(null)}>
            {assetError}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Authorised Signature *
                  </Typography>
                  <Chip
                    size="small"
                    icon={hasSignature ? <CheckCircleIcon /> : undefined}
                    label={hasSignature ? 'Uploaded' : 'Required'}
                    color={hasSignature ? 'success' : 'warning'}
                    variant="outlined"
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Upload PNG or JPG of authorised signature (max 5 MB)
                </Typography>
                {!isLocked && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      component="label"
                      variant={hasSignature ? 'outlined' : 'contained'}
                      size="small"
                      startIcon={uploadingAsset === 'sig' ? <CircularProgress size={14} /> : <UploadFileIcon />}
                      disabled={uploadingAsset === 'sig'}
                    >
                      {hasSignature ? 'Replace Signature' : 'Upload Signature'}
                      <input
                        type="file"
                        hidden
                        accept=".png,.jpg,.jpeg"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadSignature(f);
                          e.target.value = '';
                        }}
                      />
                    </Button>
                    {hasSignature && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        startIcon={<DeleteIcon />}
                        onClick={() => void handleDeleteSignature()}
                      >
                        Remove
                      </Button>
                    )}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2 }}>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Company Stamp *
                  </Typography>
                  <Chip
                    size="small"
                    icon={hasStamp ? <CheckCircleIcon /> : undefined}
                    label={hasStamp ? 'Uploaded' : 'Required'}
                    color={hasStamp ? 'success' : 'warning'}
                    variant="outlined"
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Upload PNG, JPG or PDF of official company stamp (max 5 MB)
                </Typography>
                {!isLocked && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      component="label"
                      variant={hasStamp ? 'outlined' : 'contained'}
                      size="small"
                      startIcon={uploadingAsset === 'stamp' ? <CircularProgress size={14} /> : <UploadFileIcon />}
                      disabled={uploadingAsset === 'stamp'}
                    >
                      {hasStamp ? 'Replace Stamp' : 'Upload Stamp'}
                      <input
                        type="file"
                        hidden
                        accept=".png,.jpg,.jpeg,.pdf"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadStamp(f);
                          e.target.value = '';
                        }}
                      />
                    </Button>
                    {hasStamp && (
                      <Button
                        variant="outlined"
                        color="error"
                        size="small"
                        startIcon={<DeleteIcon />}
                        onClick={() => void handleDeleteStamp()}
                      >
                        Remove
                      </Button>
                    )}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Note: Section H is marked complete when both the Declaration form is saved and the Signature &amp; Company Stamp are uploaded.
          </Typography>
        </Box>
      </SectionFormLayout>
    </SectionCard>
  );
}
