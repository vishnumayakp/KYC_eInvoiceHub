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
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import { FORM_SECTIONS } from '../../constants/formSections';
import { useSupplierFormContext } from '../../context/SupplierFormContext';
import {
  DECLARATION_STATEMENTS,
  SubmitFormError,
  type SubmissionReport,
  type SubmitResponse,
} from '../../types/submission';
import type { SectionCode } from '../../types/supplierForm';
import { formatSavedTime } from './SectionCard';
import MissingItemsList from './MissingItemsList';

interface ReviewSubmitDialogProps {
  open: boolean;
  onClose: () => void;
  onJumpToSection: (code: SectionCode, focusField?: string) => void;
  onSubmitted: (response: SubmitResponse, wasResubmission: boolean) => void;
  onConflict: (message: string) => void;
}

export default function ReviewSubmitDialog({
  open,
  onClose,
  onJumpToSection,
  onSubmitted,
  onConflict,
}: ReviewSubmitDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  const {
    sections,
    report,
    isResubmission,
    isSubmitting,
    submit,
    refresh,
  } = useSupplierFormContext();

  const [confirmed, setConfirmed] = useState(false);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [validationReport, setValidationReport] = useState<SubmissionReport | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  useEffect(() => {
    if (open) {
      setConfirmed(false);
      setLocalSubmitting(false);
      setValidationReport(null);
      setNetworkError(null);
      setLiveAnnouncement('');
    }
  }, [open]);

  const busy = isSubmitting || localSubmitting;
  const dialogTitle = isResubmission ? 'Review and Resubmit' : 'Review and Submit';
  const submitButtonLabel = isResubmission ? 'Resubmit Form' : 'Submit Form';

  const handleEditSection = (code: SectionCode, focusField?: string) => {
    onClose();
    onJumpToSection(code, focusField);
  };

  const handleConfirmSubmit = async () => {
    if (busy || !confirmed) return;
    setLocalSubmitting(true);
    setNetworkError(null);
    setValidationReport(null);
    setLiveAnnouncement('Submitting your form, please wait...');

    const wasResub = isResubmission;
    try {
      const response = await submit();
      setLiveAnnouncement('Form submitted successfully.');
      onClose();
      onSubmitted(response, wasResub);
    } catch (err: unknown) {
      if (err instanceof SubmitFormError) {
        if (err.kind === 'validation') {
          const nextReport: SubmissionReport = err.report ?? {
            canSubmit: false,
            sections: [],
            missingDocuments: [],
            crossSectionErrors: [{ field: 'form', message: err.message }],
            warnings: [],
          };
          setValidationReport(nextReport);
          setLiveAnnouncement('Submission blocked. Please review the remaining items.');
          return;
        }

        if (err.kind === 'conflict') {
          onClose();
          await refresh();
          onConflict(err.message);
          return;
        }

        setNetworkError(err.message);
        setLiveAnnouncement(err.message);
        return;
      }

      const fallbackMsg = 'Network error while submitting your form. Please try again.';
      setNetworkError(fallbackMsg);
      setLiveAnnouncement(fallbackMsg);
    } finally {
      setLocalSubmitting(false);
    }
  };

  const warnings = report?.warnings ?? [];

  return (
    <Dialog
      open={open}
      onClose={() => !busy && onClose()}
      fullScreen={fullScreen}
      maxWidth="md"
      fullWidth
      aria-labelledby="review-submit-dialog-title"
      data-testid="review-submit-dialog"
      slotProps={{
        paper: {
          sx: { borderRadius: fullScreen ? 0 : 3 },
        },
      }}
    >
      <DialogTitle
        id="review-submit-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontWeight: 700,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {dialogTitle}
        <IconButton
          size="small"
          onClick={onClose}
          disabled={busy}
          aria-label="Close review dialog"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ py: 2.5 }}>
        {/* Screen-reader live region */}
        <Box
          component="span"
          aria-live="polite"
          sx={{
            position: 'absolute',
            width: 1,
            height: 1,
            p: 0,
            m: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          {liveAnnouncement}
        </Box>

        {validationReport ? (
          <Box data-testid="dialog-validation-report">
            <Alert severity="error" sx={{ mb: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                Your form cannot be submitted yet
              </Typography>
              <Typography variant="body2">
                Select an item below to jump straight to the section and resolve it.
              </Typography>
            </Alert>
            <Paper variant="outlined" sx={{ borderRadius: 2 }}>
              <MissingItemsList
                report={validationReport}
                onSelect={handleEditSection}
                autoFocusFirst
              />
            </Paper>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            {networkError && (
              <Alert
                severity="error"
                data-testid="dialog-network-error"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    startIcon={<RefreshIcon />}
                    onClick={() => void handleConfirmSubmit()}
                    disabled={busy}
                  >
                    Retry
                  </Button>
                }
              >
                {networkError}
              </Alert>
            )}

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                Section Summary ({FORM_SECTIONS.length} sections)
              </Typography>
              <Grid container spacing={1.5} data-testid="review-sections-grid">
                {FORM_SECTIONS.map((def) => {
                  const sec = sections.find((s) => s.sectionCode === def.code);
                  return (
                    <Grid key={def.code} size={{ xs: 12, sm: 6 }}>
                      <Card
                        variant="outlined"
                        sx={{ borderRadius: 2, height: '100%' }}
                        data-testid={`review-card-${def.code}`}
                      >
                        <CardContent
                          sx={{
                            py: 1.5,
                            px: 2,
                            '&:last-child': { pb: 1.5 },
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                              <Chip
                                label={def.label}
                                size="small"
                                variant="outlined"
                                sx={{ height: 22, fontWeight: 700 }}
                              />
                              <CheckCircleIcon
                                fontSize="small"
                                color="success"
                                aria-label="Completed"
                              />
                            </Stack>
                            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap title={def.title}>
                              {def.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Saved {formatSavedTime(sec?.lastSavedAt ?? null)}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            variant="text"
                            startIcon={<EditOutlinedIcon fontSize="small" />}
                            onClick={() => handleEditSection(def.code)}
                            disabled={busy}
                            aria-label={`Edit ${def.title}`}
                            sx={{ flexShrink: 0 }}
                          >
                            Edit
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            {warnings.length > 0 && (
              <Alert
                severity="info"
                icon={<InfoOutlinedIcon />}
                data-testid="review-warnings-panel"
              >
                <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  Notices (non-blocking)
                </Typography>
                <Box component="ul" sx={{ pl: 2, m: 0 }}>
                  {warnings.map((w, idx) => (
                    <li key={`${w.field}-${idx}`}>
                      <Typography variant="body2">{w.message}</Typography>
                    </li>
                  ))}
                </Box>
              </Alert>
            )}

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                Supplier Declaration Reminder
              </Typography>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                }}
              >
                <Stack spacing={1}>
                  {DECLARATION_STATEMENTS.map((stmt) => (
                    <Typography key={stmt} variant="body2" color="text.secondary">
                      {stmt}
                    </Typography>
                  ))}
                </Stack>
              </Paper>
            </Box>

            <FormControlLabel
              control={
                <Checkbox
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={busy}
                  slotProps={{ input: { 'aria-label': 'Confirm submission accuracy' } }}
                />
              }
              label={
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  I confirm the information and documents are true, accurate and complete.
                </Typography>
              }
            />
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button onClick={onClose} disabled={busy} color="inherit">
          {validationReport ? 'Close' : 'Cancel'}
        </Button>
        {!validationReport && (
          <Button
            variant="contained"
            color="primary"
            onClick={() => void handleConfirmSubmit()}
            disabled={!confirmed || busy}
            startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
            data-testid="dialog-confirm-submit-btn"
          >
            {busy ? 'Submitting...' : submitButtonLabel}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
