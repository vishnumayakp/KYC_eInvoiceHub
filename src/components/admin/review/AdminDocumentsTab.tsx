import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { adminVerificationService } from '../../../services/adminVerificationService';
import type { AdminDocumentMetadata } from '../../../types/adminReview';

interface AdminDocumentsTabProps {
  supplierId: number;
  documents: AdminDocumentMetadata[];
  isReadOnly: boolean;
  onDocumentUpdated: () => Promise<void>;
  onToast: (message: string) => void;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminDocumentsTab({
  supplierId,
  documents,
  isReadOnly,
  onDocumentUpdated,
  onToast,
}: AdminDocumentsTabProps) {
  const [previewDoc, setPreviewDoc] = useState<AdminDocumentMetadata | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<{
    doc: AdminDocumentMetadata;
    decision: 'Verified' | 'Rejected';
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleClosePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setPreviewDoc(null);
    setPreviewError(null);
  };

  const handleOpenPreview = async (doc: AdminDocumentMetadata) => {
    setPreviewDoc(doc);
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const blob = await adminVerificationService.downloadDocument(supplierId, doc.documentId);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err: unknown) {
      setPreviewError(err instanceof Error ? err.message : 'Unable to load preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async (doc: AdminDocumentMetadata) => {
    try {
      const blob = await adminVerificationService.downloadDocument(supplierId, doc.documentId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalFileName || `${doc.documentTypeCode}.bin`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onToast('Failed to download document.');
    }
  };

  const handleOpenReview = (doc: AdminDocumentMetadata, decision: 'Verified' | 'Rejected') => {
    setReviewTarget({ doc, decision });
    setReviewNote(doc.reviewNote ?? '');
    setReviewError(null);
  };

  const handleConfirmReview = async () => {
    if (!reviewTarget || reviewSaving) return;
    setReviewSaving(true);
    setReviewError(null);
    try {
      await adminVerificationService.reviewDocument(supplierId, reviewTarget.doc.documentId, {
        decision: reviewTarget.decision,
        note: reviewNote.trim() || undefined,
      });
      const label = reviewTarget.decision === 'Verified' ? 'verified' : 'rejected';
      setReviewTarget(null);
      await onDocumentUpdated();
      onToast(`Document marked as ${label}.`);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'Failed to update document status.');
    } finally {
      setReviewSaving(false);
    }
  };

  const renderStatusChip = (doc: AdminDocumentMetadata) => {
    if (!doc.documentId || !doc.originalFileName) {
      return doc.isRequiredNow ? (
        <Chip size="small" label="Missing" color="error" variant="filled" />
      ) : (
        <Chip size="small" label="Not uploaded" variant="outlined" />
      );
    }
    if (doc.uploadStatus === 'Verified') {
      return <Chip size="small" icon={<CheckCircleIcon />} label="Verified" color="success" />;
    }
    if (doc.uploadStatus === 'Rejected') {
      return <Chip size="small" icon={<HighlightOffIcon />} label="Rejected" color="error" />;
    }
    return <Chip size="small" label="Uploaded" color="info" variant="outlined" />;
  };

  const isPdf = previewDoc?.contentType?.toLowerCase().includes('pdf');

  return (
    <Box data-testid="admin-documents-tab">
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5 }}>
        <Table size="small">
          <TableHead sx={{ bgcolor: 'action.hover' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Document Type</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>File Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Size</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Uploaded</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Required Now</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.map((doc) => {
              const hasFile = doc.documentId > 0 && Boolean(doc.originalFileName);
              return (
                <TableRow key={doc.documentTypeCode} hover data-testid={`admin-doc-row-${doc.documentTypeCode}`}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {doc.title}
                    </Typography>
                    {doc.reviewNote && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Note: {doc.reviewNote}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color={hasFile ? 'text.primary' : 'text.secondary'}>
                      {doc.originalFileName ?? 'Not provided'}
                    </Typography>
                  </TableCell>
                  <TableCell>{formatFileSize(doc.fileSizeBytes)}</TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={doc.isRequiredNow ? 'Required' : 'Optional'}
                      color={doc.isRequiredNow ? 'warning' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{renderStatusChip(doc)}</TableCell>
                  <TableCell align="right">
                    {hasFile ? (
                      <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                        <Tooltip title="Preview">
                          <IconButton
                            size="small"
                            onClick={() => void handleOpenPreview(doc)}
                            aria-label={`Preview ${doc.title}`}
                            data-testid={`doc-preview-btn-${doc.documentTypeCode}`}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Download">
                          <IconButton
                            size="small"
                            onClick={() => void handleDownload(doc)}
                            aria-label={`Download ${doc.title}`}
                          >
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {!isReadOnly && (
                          <>
                            <Tooltip title="Verify document">
                              <IconButton
                                size="small"
                                color="success"
                                onClick={() => handleOpenReview(doc, 'Verified')}
                                aria-label={`Verify ${doc.title}`}
                                data-testid={`doc-verify-btn-${doc.documentTypeCode}`}
                              >
                                <CheckCircleIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Reject document">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleOpenReview(doc, 'Rejected')}
                                aria-label={`Reject ${doc.title}`}
                                data-testid={`doc-reject-btn-${doc.documentTypeCode}`}
                              >
                                <HighlightOffIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </Stack>
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        —
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Preview Dialog */}
      <Dialog
        open={Boolean(previewDoc)}
        onClose={handleClosePreview}
        maxWidth="md"
        fullWidth
        data-testid="admin-doc-preview-dialog"
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
          {previewDoc?.title}
          <IconButton size="small" onClick={handleClosePreview} aria-label="Close document preview">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {previewLoading ? (
            <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : previewError ? (
            <Alert severity="error">{previewError}</Alert>
          ) : previewUrl ? (
            isPdf ? (
              <Box
                component="iframe"
                src={previewUrl}
                title={previewDoc?.originalFileName ?? 'Document preview'}
                sx={{ width: '100%', height: 520, border: 0, borderRadius: 1 }}
              />
            ) : (
              <Box sx={{ textAlign: 'center' }}>
                <Box
                  component="img"
                  src={previewUrl}
                  alt={previewDoc?.originalFileName ?? 'Document preview'}
                  sx={{ maxWidth: '100%', maxHeight: 520, objectFit: 'contain', borderRadius: 1 }}
                />
              </Box>
            )
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePreview}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Verify / Reject Document Dialog */}
      <Dialog
        open={Boolean(reviewTarget)}
        onClose={() => !reviewSaving && setReviewTarget(null)}
        maxWidth="xs"
        fullWidth
        data-testid="admin-doc-review-dialog"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {reviewTarget?.decision === 'Verified' ? 'Verify Document' : 'Reject Document'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {reviewTarget?.doc.title}
            </Typography>
            {reviewError && <Alert severity="error">{reviewError}</Alert>}
            <TextField
              label="Optional review note"
              multiline
              minRows={2}
              fullWidth
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              disabled={reviewSaving}
              helperText={`${reviewNote.length} / 500 characters`}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewTarget(null)} disabled={reviewSaving} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            color={reviewTarget?.decision === 'Verified' ? 'success' : 'error'}
            onClick={() => void handleConfirmReview()}
            disabled={reviewSaving}
            data-testid="confirm-doc-review-btn"
          >
            {reviewSaving ? 'Saving...' : `Confirm ${reviewTarget?.decision}`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
