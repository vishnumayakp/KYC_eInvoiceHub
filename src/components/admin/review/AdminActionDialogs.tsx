import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import { adminVerificationService } from '../../../services/adminVerificationService';
import { AdminApiError, type SectionIData } from '../../../types/adminReview';

interface BaseDialogProps {
  open: boolean;
  supplierId: number;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function RequestInfoDialog({ open, supplierId, onClose, onSuccess }: BaseDialogProps) {
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDetails('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const trimmed = details.trim();
  const isValid = trimmed.length >= 10 && trimmed.length <= 2000;

  const handleSubmit = async () => {
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await adminVerificationService.requestInfo(supplierId, trimmed);
      onClose();
      onSuccess('Additional information requested. Supplier form is now unlocked.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="sm"
      fullWidth
      aria-labelledby="request-info-title"
      data-testid="request-info-dialog"
    >
      <DialogTitle id="request-info-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Request Additional Information
        <IconButton size="small" onClick={onClose} disabled={submitting} aria-label="Close request info dialog">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Alert severity="info">
            The supplier&apos;s form will be unlocked and they will see this message.
          </Alert>
          {error && (
            <Alert severity="error" data-testid="request-info-error">
              {error}
            </Alert>
          )}
          <TextField
            label="Details for supplier"
            multiline
            minRows={4}
            maxRows={8}
            fullWidth
            required
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            disabled={submitting}
            helperText={`${trimmed.length} / 2000 characters (minimum 10)`}
            error={details.length > 0 && !isValid}
            slotProps={{ htmlInput: { maxLength: 2000, 'aria-label': 'Additional information details' } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          color="warning"
          onClick={() => void handleSubmit()}
          disabled={!isValid || submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
          data-testid="confirm-request-info-btn"
        >
          {submitting ? 'Sending...' : 'Request Information'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

interface ApproveDialogProps extends BaseDialogProps {
  sectionI: SectionIData;
  defaultApprover?: string;
}

export function ApproveSupplierDialog({
  open,
  supplierId,
  sectionI,
  defaultApprover,
  onClose,
  onSuccess,
}: ApproveDialogProps) {
  const [approvedBy, setApprovedBy] = useState('');
  const [nextReviewDate, setNextReviewDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unmetList, setUnmetList] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setApprovedBy(sectionI.approvedBy ?? defaultApprover ?? '');
      setNextReviewDate(sectionI.nextReviewDate ? sectionI.nextReviewDate.split('T')[0] : '');
      setError(null);
      setUnmetList([]);
      setSubmitting(false);
    }
  }, [open, sectionI.approvedBy, sectionI.nextReviewDate, defaultApprover]);

  const prerequisites = [
    { key: 'StandardVerificationCompleted', label: 'Standard Verification Completed', met: sectionI.standardVerificationCompleted },
    { key: 'TradeLicenceVerified', label: 'Trade Licence Verified', met: sectionI.tradeLicenceVerified },
    { key: 'BankDetailsVerified', label: 'Bank Details Verified', met: sectionI.bankDetailsVerified },
  ];

  const allPrereqsMet = prerequisites.every((p) => p.met);
  const isFutureDate = Boolean(nextReviewDate && new Date(nextReviewDate) > new Date(new Date().toDateString()));
  const canConfirm = allPrereqsMet && approvedBy.trim().length > 0 && isFutureDate;

  const handleSubmit = async () => {
    if (!canConfirm || submitting) return;
    setSubmitting(true);
    setError(null);
    setUnmetList([]);
    try {
      await adminVerificationService.approve(supplierId, {
        approvedBy: approvedBy.trim(),
        nextReviewDate,
      });
      onClose();
      onSuccess('Supplier approved successfully.');
    } catch (err: unknown) {
      if (err instanceof AdminApiError) {
        setError(err.message);
        if (err.unmetPrerequisites?.length) {
          setUnmetList(err.unmetPrerequisites);
        }
      } else {
        setError('Failed to approve supplier.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="sm"
      fullWidth
      aria-labelledby="approve-supplier-title"
      data-testid="approve-supplier-dialog"
    >
      <DialogTitle id="approve-supplier-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Approve Supplier
        <IconButton size="small" onClick={onClose} disabled={submitting} aria-label="Close approve dialog">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && (
            <Alert severity="error" data-testid="approve-error">
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {error}
              </Typography>
              {unmetList.length > 0 && (
                <Box component="ul" sx={{ pl: 2, mb: 0, mt: 0.5 }}>
                  {unmetList.map((u) => (
                    <li key={u}>
                      <Typography variant="caption">{u}</Typography>
                    </li>
                  ))}
                </Box>
              )}
            </Alert>
          )}

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
              Approval Prerequisites (Section I)
            </Typography>
            <List dense disablePadding data-testid="approve-prerequisites-list">
              {prerequisites.map((p) => (
                <ListItem key={p.key} disableGutters>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    {p.met ? (
                      <CheckCircleIcon fontSize="small" color="success" aria-label="Met" />
                    ) : (
                      <CancelIcon fontSize="small" color="error" aria-label="Not met" />
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={p.label}
                    secondary={p.met ? 'Completed' : 'Required in Section I before approval'}
                    slotProps={{
                      secondary: {
                        variant: 'caption',
                        color: p.met ? 'success.main' : 'error.main',
                      },
                    }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>

          <TextField
            label="Approved By"
            size="small"
            fullWidth
            required
            value={approvedBy}
            onChange={(e) => setApprovedBy(e.target.value)}
            disabled={submitting}
          />

          <TextField
            label="Next Review Date"
            type="date"
            size="small"
            fullWidth
            required
            value={nextReviewDate}
            onChange={(e) => setNextReviewDate(e.target.value)}
            disabled={submitting}
            slotProps={{ inputLabel: { shrink: true } }}
            error={Boolean(nextReviewDate) && !isFutureDate}
            helperText={
              Boolean(nextReviewDate) && !isFutureDate
                ? 'Next Review Date must be in the future.'
                : 'Select the scheduled future KYC review date.'
            }
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          color="success"
          onClick={() => void handleSubmit()}
          disabled={!canConfirm || submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
          data-testid="confirm-approve-btn"
        >
          {submitting ? 'Approving...' : 'Approve Supplier'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function RejectSupplierDialog({ open, supplierId, onClose, onSuccess }: BaseDialogProps) {
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setConfirmed(false);
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const trimmed = reason.trim();
  const isValid = trimmed.length >= 10 && trimmed.length <= 1000 && confirmed;

  const handleSubmit = async () => {
    if (!isValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await adminVerificationService.reject(supplierId, trimmed);
      onClose();
      onSuccess('Supplier submission has been permanently rejected.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reject supplier.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="sm"
      fullWidth
      aria-labelledby="reject-supplier-title"
      data-testid="reject-supplier-dialog"
    >
      <DialogTitle id="reject-supplier-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Reject Supplier
        <IconButton size="small" onClick={onClose} disabled={submitting} aria-label="Close reject dialog">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Alert severity="error">
            This is permanent and locks the supplier&apos;s form. The supplier will not be able to resubmit.
          </Alert>
          {error && (
            <Alert severity="error" data-testid="reject-error">
              {error}
            </Alert>
          )}
          <TextField
            label="Rejection reason"
            multiline
            minRows={4}
            maxRows={8}
            fullWidth
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={submitting}
            helperText={`${trimmed.length} / 1000 characters (minimum 10)`}
            error={reason.length > 0 && (trimmed.length < 10 || trimmed.length > 1000)}
            slotProps={{ htmlInput: { maxLength: 1000, 'aria-label': 'Rejection reason' } }}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                disabled={submitting}
                slotProps={{ input: { 'aria-label': 'Confirm permanent rejection' } }}
              />
            }
            label={
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                I understand this rejection is final and permanently locks the supplier&apos;s form.
              </Typography>
            }
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={() => void handleSubmit()}
          disabled={!isValid || submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
          data-testid="confirm-reject-btn"
        >
          {submitting ? 'Rejecting...' : 'Reject Permanently'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
