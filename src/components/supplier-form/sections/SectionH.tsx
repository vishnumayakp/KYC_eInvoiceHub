import { useCallback, useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography,
  useTheme,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DeleteIcon from '@mui/icons-material/Delete';
import DrawIcon from '@mui/icons-material/Draw';
import ClearIcon from '@mui/icons-material/Clear';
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
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
  const [stampPreviewUrl, setStampPreviewUrl] = useState<string | null>(null);
  const [stampIsPdf, setStampIsPdf] = useState<boolean>(false);

  const [sigTab, setSigTab] = useState<number>(0); // 0 = Draw, 1 = Upload
  const [uploadingAsset, setUploadingAsset] = useState<'sig' | 'stamp' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<'sig' | 'stamp' | null>(null);

  // Canvas drawing state
  const theme = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const [hasDrawnStroke, setHasDrawnStroke] = useState<boolean>(false);

  useEffect(() => {
    if (globalForm?.data?.declaration) {
      setHasSignature(Boolean(globalForm.data.declaration.hasSignature));
      setHasStamp(Boolean(globalForm.data.declaration.hasCompanyStamp));
    }
  }, [globalForm]);

  const loadSignaturePreview = useCallback(async () => {
    if (!hasSignature) {
      setSignaturePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    try {
      const blob = await supplierSectionService.downloadSignature();
      const url = URL.createObjectURL(blob);
      setSignaturePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      // Preview optional if blob unavailable in mock environment
    }
  }, [hasSignature]);

  const loadStampPreview = useCallback(async () => {
    if (!hasStamp) {
      setStampPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setStampIsPdf(false);
      return;
    }
    try {
      const blob = await supplierSectionService.downloadCompanyStamp();
      const url = URL.createObjectURL(blob);
      setStampIsPdf(blob.type.includes('pdf'));
      setStampPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      // Preview optional
    }
  }, [hasStamp]);

  useEffect(() => {
    void loadSignaturePreview();
  }, [loadSignaturePreview]);

  useEffect(() => {
    void loadStampPreview();
  }, [loadStampPreview]);

  useEffect(() => {
    return () => {
      if (signaturePreviewUrl) URL.revokeObjectURL(signaturePreviewUrl);
      if (stampPreviewUrl) URL.revokeObjectURL(stampPreviewUrl);
    };
  }, [signaturePreviewUrl, stampPreviewUrl]);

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

  // ── Canvas Helpers ────────────────────────────────────────────────────────
  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (clientX: number, clientY: number) => {
    if (isLocked) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    isDrawingRef.current = true;
    const { x, y } = getCanvasPoint(clientX, clientY);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = theme.customTokens.inkCanvas;
  };

  const moveDraw = (clientX: number, clientY: number) => {
    if (!isDrawingRef.current || isLocked) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCanvasPoint(clientX, clientY);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawnStroke(true);
  };

  const endDraw = () => {
    isDrawingRef.current = false;
  };

  const handleMouseDown = (e: MouseEvent<HTMLCanvasElement>) => startDraw(e.clientX, e.clientY);
  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => moveDraw(e.clientX, e.clientY);
  const handleTouchStart = (e: TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    if (t) startDraw(t.clientX, t.clientY);
  };
  const handleTouchMove = (e: TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    if (t) moveDraw(t.clientX, t.clientY);
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnStroke(false);
  };

  const handleSaveDrawnSignature = async () => {
    if (isLocked || !canvasRef.current) return;
    setUploadingAsset('sig');
    setAssetError(null);
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      await supplierSectionService.uploadSignatureBase64(dataUrl);
      setHasSignature(true);
      await loadSignaturePreview();
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to save drawn signature.');
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleUploadSignature = async (file: File) => {
    if (isLocked) return;
    setUploadingAsset('sig');
    setUploadProgress(0);
    setAssetError(null);
    try {
      await supplierSectionService.uploadSignatureFile(file, (pct) => setUploadProgress(pct));
      setHasSignature(true);
      await loadSignaturePreview();
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to upload signature. Please use PNG or JPG under 5 MB.');
    } finally {
      setUploadingAsset(null);
      setUploadProgress(0);
    }
  };

  const handleUploadStamp = async (file: File) => {
    if (isLocked) return;
    setUploadingAsset('stamp');
    setUploadProgress(0);
    setAssetError(null);
    try {
      await supplierSectionService.uploadCompanyStamp(file, (pct) => setUploadProgress(pct));
      setHasStamp(true);
      await loadStampPreview();
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to upload company stamp. Please use PNG, JPG or PDF under 5 MB.');
    } finally {
      setUploadingAsset(null);
      setUploadProgress(0);
    }
  };

  const handleConfirmDeleteAsset = async () => {
    if (isLocked || !confirmDelete) return;
    setAssetError(null);
    try {
      if (confirmDelete === 'sig') {
        await supplierSectionService.deleteSignature();
        setHasSignature(false);
      } else {
        await supplierSectionService.deleteCompanyStamp();
        setHasStamp(false);
      }
      setConfirmDelete(null);
      await refreshGlobalForm();
    } catch {
      setAssetError('Failed to remove file.');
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

        <Grid container spacing={2.5}>
          {/* Signature Card: Draw Pad + Upload Tabs */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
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

                {signaturePreviewUrl && (
                  <Box
                    sx={{
                      mb: 2,
                      p: 1.5,
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1.5,
                      bgcolor: 'background.default',
                      textAlign: 'center',
                    }}
                  >
                    <Box
                      component="img"
                      src={signaturePreviewUrl}
                      alt="Uploaded signature preview"
                      sx={{ maxHeight: 100, maxWidth: '100%', objectFit: 'contain' }}
                    />
                  </Box>
                )}

                {!isLocked && (
                  <>
                    <Tabs
                      value={sigTab}
                      onChange={(_, v: number) => setSigTab(v)}
                      sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
                      aria-label="Signature input method"
                    >
                      <Tab icon={<DrawIcon fontSize="small" />} iconPosition="start" label="Draw Signature" />
                      <Tab icon={<UploadFileIcon fontSize="small" />} iconPosition="start" label="Upload File" />
                    </Tabs>

                    {sigTab === 0 ? (
                      <Box>
                        <Box
                          sx={{
                            border: 1,
                            borderStyle: 'dashed',
                            borderColor: 'divider',
                            borderRadius: 1.5,
                            bgcolor: 'common.white',
                            overflow: 'hidden',
                            mb: 1.5,
                          }}
                        >
                          <Box
                            component="canvas"
                            ref={canvasRef}
                            width={420}
                            height={140}
                            data-testid="signature-canvas"
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={endDraw}
                            onMouseLeave={endDraw}
                            onTouchStart={handleTouchStart}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={endDraw}
                            sx={{ width: '100%', height: 140, display: 'block', cursor: 'crosshair', touchAction: 'none' }}
                          />
                        </Box>
                        <Stack direction="row" spacing={1}>
                          <Button
                            variant="contained"
                            size="small"
                            disabled={!hasDrawnStroke || uploadingAsset === 'sig'}
                            startIcon={uploadingAsset === 'sig' ? <CircularProgress size={14} /> : <CheckCircleIcon />}
                            onClick={() => void handleSaveDrawnSignature()}
                          >
                            Save Drawn Signature
                          </Button>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<ClearIcon />}
                            onClick={handleClearCanvas}
                          >
                            Clear
                          </Button>
                          {hasSignature && (
                            <Button
                              variant="outlined"
                              color="error"
                              size="small"
                              startIcon={<DeleteIcon />}
                              onClick={() => setConfirmDelete('sig')}
                            >
                              Remove
                            </Button>
                          )}
                        </Stack>
                      </Box>
                    ) : (
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                          Upload PNG or JPG of authorised signature (max 5 MB)
                        </Typography>
                        {uploadingAsset === 'sig' && (
                          <LinearProgress
                            variant={uploadProgress > 0 ? 'determinate' : 'indeterminate'}
                            value={uploadProgress}
                            sx={{ mb: 1.5, height: 6, borderRadius: 3 }}
                          />
                        )}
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
                              data-testid="signature-file-input"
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
                              onClick={() => setConfirmDelete('sig')}
                            >
                              Remove
                            </Button>
                          )}
                        </Stack>
                      </Box>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Company Stamp Card */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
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

                {stampPreviewUrl && (
                  <Box
                    sx={{
                      mb: 2,
                      p: 1.5,
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1.5,
                      bgcolor: 'background.default',
                      textAlign: 'center',
                    }}
                  >
                    {stampIsPdf ? (
                      <Typography variant="caption" color="text.secondary">
                        PDF company stamp uploaded
                      </Typography>
                    ) : (
                      <Box
                        component="img"
                        src={stampPreviewUrl}
                        alt="Uploaded company stamp preview"
                        sx={{ maxHeight: 120, maxWidth: '100%', objectFit: 'contain' }}
                      />
                    )}
                  </Box>
                )}

                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Upload PNG, JPG or PDF of official company stamp (max 5 MB)
                </Typography>

                {uploadingAsset === 'stamp' && (
                  <LinearProgress
                    variant={uploadProgress > 0 ? 'determinate' : 'indeterminate'}
                    value={uploadProgress}
                    sx={{ mb: 1.5, height: 6, borderRadius: 3 }}
                  />
                )}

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
                        data-testid="stamp-file-input"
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
                        onClick={() => setConfirmDelete('stamp')}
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

        <Alert severity={hasSignature && hasStamp ? 'success' : 'info'} sx={{ mt: 2.5 }}>
          Section H becomes <strong>Completed</strong> only when the declaration form text is saved AND both the Authorised Signature and Company Stamp are uploaded.
        </Alert>
      </SectionFormLayout>

      {/* Delete Signature / Stamp Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        aria-labelledby="delete-asset-title"
      >
        <DialogTitle id="delete-asset-title">
          Remove {confirmDelete === 'sig' ? 'Authorised Signature' : 'Company Stamp'}?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Removing this file will revert Section H from Completed until a new file is uploaded.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => void handleConfirmDeleteAsset()}>
            Confirm Remove
          </Button>
        </DialogActions>
      </Dialog>
    </SectionCard>
  );
}
