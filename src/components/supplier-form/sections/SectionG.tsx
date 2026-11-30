import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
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
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import {
  supplierSectionService,
  type DocumentChecklistItem,
  type SectionGResponse,
} from '../../../services/supplierSectionService';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import SectionCard from '../SectionCard';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function SectionG() {
  const { sections, isLocked, setActiveSection, refresh: refreshGlobalForm } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === 'G');

  const [data, setData] = useState<SectionGResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingCode, setUploadingCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleUpload = async (item: DocumentChecklistItem, file: File) => {
    if (isLocked) return;
    setUploadingCode(item.documentTypeCode);
    setErrorMsg(null);
    try {
      await supplierSectionService.uploadDocument(item.documentTypeCode, file);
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
    }
  };

  const handleDelete = async (documentId: number) => {
    if (isLocked) return;
    setErrorMsg(null);
    try {
      await supplierSectionService.deleteDocument(documentId);
      await loadSectionG();
      await refreshGlobalForm();
    } catch {
      setErrorMsg('Failed to remove document.');
    }
  };

  const handleDownload = async (documentId: number, fileName: string) => {
    try {
      const blob = await supplierSectionService.downloadDocument(documentId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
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
        <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      ) : (
        <Box>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          {data && (
            <Card variant="outlined" sx={{ mb: 3, bgcolor: 'action.hover' }}>
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Required Documents Progress: {data.uploadedRequiredCount} of {data.requiredCount} uploaded
                  </Typography>
                  <Chip
                    size="small"
                    icon={data.isSectionComplete ? <CheckCircleIcon /> : undefined}
                    label={data.isSectionComplete ? 'All Required Uploaded' : 'Pending Required Uploads'}
                    color={data.isSectionComplete ? 'success' : 'warning'}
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
              const isRequired = item.effectiveRequirement === 'Required';
              const uploaded = item.uploadedDocument;
              const isUploading = uploadingCode === item.documentTypeCode;

              return (
                <Grid key={item.documentTypeCode} size={{ xs: 12 }}>
                  <Card variant="outlined" sx={{ borderRadius: 2 }}>
                    <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={2}
                        sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
                      >
                        <Box sx={{ flex: 1 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                              {item.itemNumber}. {item.title}
                            </Typography>
                            <Chip
                              size="small"
                              label={isRequired ? 'Required' : 'Conditional / Optional'}
                              color={isRequired ? 'error' : 'default'}
                              variant={isRequired ? 'filled' : 'outlined'}
                            />
                            {uploaded && (
                              <Chip
                                size="small"
                                icon={<CheckCircleIcon />}
                                label="Uploaded"
                                color="success"
                                variant="outlined"
                              />
                            )}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {item.descriptionHint} (Accepted: {item.acceptedExtensions.join(', ')} · Max 5 MB)
                          </Typography>
                          {item.triggerReason && (
                            <Typography variant="caption" color="warning.main" sx={{ display: 'block', fontWeight: 600 }}>
                              Reason: {item.triggerReason}
                            </Typography>
                          )}
                          {uploaded && (
                            <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>
                              {uploaded.originalFileName} ({formatBytes(uploaded.fileSizeBytes)})
                            </Typography>
                          )}
                        </Box>

                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          {uploaded && (
                            <>
                              <Tooltip title="Download document">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => void handleDownload(uploaded.documentId, uploaded.originalFileName)}
                                >
                                  <DownloadIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {!isLocked && (
                                <Tooltip title="Delete document">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => void handleDelete(uploaded.documentId)}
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
    </SectionCard>
  );
}
