import { useCallback, useEffect, useState, type DragEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import { supplierSectionService } from '../../../services/supplierSectionService';
import type { DocumentChecklistItem, DocumentMetadata, SectionGResponse } from '../../../types/sections/sectionG';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function validateClientFile(file: File): string | null {
  if (file.size === 0) return 'Selected file is empty.';
  if (file.size > MAX_FILE_SIZE_BYTES) return 'File exceeds the 5 MB size limit.';
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) return 'Only PDF, PNG, JPG, and JPEG files are accepted.';
  return null;
}

interface PreviewState {
  fileName: string;
  contentType: string;
  blobUrl: string;
}

export default function SectionG() {
  const { sections, isLocked, setActiveSection, refresh: refreshGlobalForm } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'G');

  const [data, setData] = useState<SectionGResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingCode, setUploadingCode] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [dragOverCode, setDragOverCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string; fileName: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSectionG = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await supplierSectionService.getSectionG();
      setData(res);
    } catch {
      setErrorMsg('Failed to load document checklist.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSectionG();
  }, [loadSectionG]);

  // Revoke any active preview blob URL on unmount
  useEffect(() => {
    return () => {
      if (preview?.blobUrl) {
        URL.revokeObjectURL(preview.blobUrl);
      }
    };
  }, [preview]);

  const handleClosePreview = () => {
    if (preview?.blobUrl) {
      URL.revokeObjectURL(preview.blobUrl);
    }
    setPreview(null);
  };

  const handleUpload = async (item: DocumentChecklistItem, file: File) => {
    if (isLocked) return;
    const validationErr = validateClientFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setUploadingCode(item.code);
    setUploadProgress(0);
    setErrorMsg(null);
    try {
      await supplierSectionService.uploadDocument(item.code, file, (pct) => {
        setUploadProgress(pct);
      });
      await loadSectionG();
      await refreshGlobalForm();
    } catch (err: unknown) {
      const axiosMsg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : null;
      setErrorMsg(axiosMsg || `Failed to upload ${file.name}. Check file format (PDF/PNG/JPG) and size (max 5 MB).`);
    } finally {
      setUploadingCode(null);
      setUploadProgress(0);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, item: DocumentChecklistItem) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverCode(null);
    if (isLocked) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleUpload(item, file);
    }
  };

  const handleConfirmDelete = async () => {
    if (isLocked || !deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await supplierSectionService.deleteDocument(deleteTarget.id);
      setDeleteTarget(null);
      await loadSectionG();
      await refreshGlobalForm();
    } catch {
      setErrorMsg('Failed to remove document.');
    } finally {
      setDeleting(false);
    }
  };

  const handlePreview = async (doc: DocumentMetadata) => {
    setPreviewLoadingId(doc.id);
    setErrorMsg(null);
    try {
      const blob = await supplierSectionService.downloadDocument(doc.id);
      const blobUrl = URL.createObjectURL(blob);
      setPreview({
        fileName: doc.fileName,
        contentType: doc.contentType || blob.type || 'application/octet-stream',
        blobUrl,
      });
    } catch {
      setErrorMsg('Failed to load document preview.');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleDownload = async (doc: DocumentMetadata) => {
    try {
      const blob = await supplierSectionService.downloadDocument(doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg('Failed to download document.');
    }
  };

  return (
    <SectionCard
      code="G"
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={false}
    >
      {loading ? (
        <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }} data-testid="section-g-loading">
          <CircularProgress />
        </Box>
      ) : (
        <Box>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)} role="alert">
              {errorMsg}
            </Alert>
          )}

          {data && (
            <Card variant="outlined" sx={{ mb: 3, bgcolor: 'action.hover' }} data-testid="section-g-progress-card">
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Required Documents Progress: {data.uploadedRequiredCount} of {data.requiredCount} uploaded
                  </Typography>
                  <Chip
                    size="small"
                    icon={data.allRequiredUploaded ? <CheckCircleIcon /> : undefined}
                    label={data.allRequiredUploaded ? 'All Required Uploaded' : 'Pending Required Uploads'}
                    color={data.allRequiredUploaded ? 'success' : 'warning'}
                  />
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={data.requiredCount > 0 ? Math.min(100, (data.uploadedRequiredCount / data.requiredCount) * 100) : 100}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </CardContent>
            </Card>
          )}

          <Grid container spacing={2}>
            {(data?.items ?? []).map((item) => {
              const isRequiredNow = item.isRequiredNow;
              const uploaded = item.document;
              const isUploading = uploadingCode === item.code;
              const isDragOver = dragOverCode === item.code;

              return (
                <Grid key={item.code} size={{ xs: 12 }}>
                  <Card
                    variant="outlined"
                    data-testid={`doc-row-${item.code}`}
                    onDragOver={(e) => {
                      if (!isLocked) {
                        e.preventDefault();
                        setDragOverCode(item.code);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverCode === item.code) setDragOverCode(null);
                    }}
                    onDrop={(e) => handleDrop(e, item)}
                    sx={{
                      borderRadius: 2,
                      borderStyle: isDragOver ? 'dashed' : 'solid',
                      borderColor: isDragOver ? 'primary.main' : 'divider',
                      bgcolor: isDragOver ? 'action.hover' : 'background.paper',
                      transition: 'border-color 0.2s ease, background-color 0.2s ease',
                    }}
                  >
                    <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={2}
                        sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
                      >
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5, rowGap: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                              {item.itemNumber}. {item.title}
                            </Typography>
                            <Chip
                              size="small"
                              label={isRequiredNow ? 'Required' : 'Conditional'}
                              color={isRequiredNow ? 'error' : 'default'}
                              variant={isRequiredNow ? 'filled' : 'outlined'}
                            />
                            {uploaded && (
                              <Chip
                                size="small"
                                icon={<CheckCircleIcon />}
                                label={uploaded.uploadStatus || 'Uploaded'}
                                color={uploaded.uploadStatus === 'Rejected' ? 'error' : 'success'}
                                variant="outlined"
                              />
                            )}
                          </Stack>

                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {item.hint} (Accepted: PDF, PNG, JPG · Max 5 MB)
                          </Typography>

                          {!isLocked && !uploaded && (
                            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 1, color: 'text.secondary' }}>
                              <CloudUploadIcon fontSize="small" />
                              <Typography variant="caption">
                                Drag &amp; drop a file onto this card or click Upload
                              </Typography>
                            </Stack>
                          )}

                          {uploaded && (
                            <Typography variant="body2" sx={{ mt: 1, fontWeight: 600, wordBreak: 'break-word' }}>
                              {uploaded.fileName} ({formatBytes(uploaded.fileSizeBytes)})
                            </Typography>
                          )}

                          {isUploading && (
                            <Box sx={{ mt: 1.5 }}>
                              <LinearProgress
                                variant={uploadProgress > 0 ? 'determinate' : 'indeterminate'}
                                value={uploadProgress}
                                sx={{ height: 6, borderRadius: 3 }}
                              />
                              <Typography variant="caption" color="text.secondary">
                                Uploading… {uploadProgress > 0 ? `${uploadProgress}%` : ''}
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
                          {uploaded && (
                            <>
                              <Tooltip title="Preview document">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  aria-label={`Preview ${item.title}`}
                                  disabled={previewLoadingId === uploaded.id}
                                  onClick={() => void handlePreview(uploaded)}
                                >
                                  {previewLoadingId === uploaded.id ? (
                                    <CircularProgress size={16} />
                                  ) : (
                                    <VisibilityIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Download document">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  aria-label={`Download ${item.title}`}
                                  onClick={() => void handleDownload(uploaded)}
                                >
                                  <DownloadIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {!isLocked && (
                                <Tooltip title="Delete document">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    aria-label={`Delete ${item.title}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        id: uploaded.id,
                                        title: item.title,
                                        fileName: uploaded.fileName,
                                      })
                                    }
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </>
                          )}
                          {!isLocked && (
                            <Button
                              component="label"
                              variant={uploaded ? 'outlined' : 'contained'}
                              size="small"
                              startIcon={isUploading ? <CircularProgress size={14} /> : <UploadFileIcon />}
                              disabled={isUploading}
                            >
                              {uploaded ? 'Replace' : 'Upload'}
                              <input
                                type="file"
                                hidden
                                data-testid={`file-input-${item.code}`}
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUpload(item, f);
                                  e.target.value = '';
                                }}
                              />
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => setActiveSection('H')}
            >
              Continue to Declaration (Section H)
            </Button>
          </Box>
        </Box>
      )}

      {/* Document Preview Dialog */}
      <Dialog
        open={Boolean(preview)}
        onClose={handleClosePreview}
        maxWidth="md"
        fullWidth
        aria-labelledby="doc-preview-title"
      >
        <DialogTitle id="doc-preview-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" component="span" sx={{ fontWeight: 700 }}>
            {preview?.fileName}
          </Typography>
          <IconButton aria-label="Close preview" size="small" onClick={handleClosePreview}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ minHeight: 420, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {preview?.contentType.includes('pdf') ? (
            <Box
              component="iframe"
              title={preview.fileName}
              src={preview.blobUrl}
              sx={{ width: '100%', height: 500, border: 0 }}
            />
          ) : (
            <Box
              component="img"
              src={preview?.blobUrl}
              alt={preview?.fileName}
              sx={{ maxWidth: '100%', maxHeight: 500, objectFit: 'contain' }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePreview}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        aria-labelledby="delete-doc-title"
      >
        <DialogTitle id="delete-doc-title">Remove Document?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to remove <strong>{deleteTarget?.fileName}</strong> from{' '}
            <strong>{deleteTarget?.title}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={deleting}
            onClick={() => void handleConfirmDelete()}
          >
            {deleting ? 'Removing…' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </SectionCard>
  );
}
