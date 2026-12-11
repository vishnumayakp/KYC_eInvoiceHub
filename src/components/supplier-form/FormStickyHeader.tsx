import { useState, type MouseEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  Paper,
  Popover,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { keyframes, useTheme } from '@mui/material/styles';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SendIcon from '@mui/icons-material/Send';
import StatusChip from '../common/StatusChip';
import { ExportButton } from '../common/ExportButton';
import { useSupplierFormContext } from '../../context/SupplierFormContext';
import { useExport } from '../../hooks/useExport';
import { exportService } from '../../services/exportService';
import { downloadKycDocument, loadSupplierPrintData } from '../../utils/kycPrintTemplate';
import type { SectionCode } from '../../types/supplierForm';
import FormProgressBar from './FormProgressBar';
import MissingItemsList from './MissingItemsList';

const readyPulse = keyframes`
  0% { box-shadow: 0 0 0 0 transparent; }
  50% { box-shadow: 0 0 0 6px currentColor; }
  100% { box-shadow: 0 0 0 0 transparent; }
`;

export const buildSubmitTooltip = (missingTitles: string[], canSubmit: boolean, isResubmission: boolean): string => {
  if (canSubmit) {
    return isResubmission ? 'All checks passed. Ready to resubmit your form.' : 'All checks passed. Ready to submit your form.';
  }
  return missingTitles.length > 0
    ? `Complete these sections first: ${missingTitles.join(', ')}`
    : 'Complete all required sections and documents before submitting.';
};

interface FormStickyHeaderProps {
  onOpenSubmitDialog?: () => void;
  onJumpToSection?: (code: SectionCode, focusField?: string) => void;
}

/** Sticky header that sits directly below the app bar. */
export default function FormStickyHeader({
  onOpenSubmitDialog,
  onJumpToSection,
}: FormStickyHeaderProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const {
    loading,
    form,
    overallStatus,
    completionPercent,
    completedCount,
    totalSections,
    missingSections,
    canSubmit,
    report,
    missingCount,
    isLocked,
    isResubmission,
    isSubmitting,
    navigateToSection,
  } = useSupplierFormContext();

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    run: runExport,
    isLoading: isExporting,
    snackbar: exportSnackbar,
    liveMessage: exportLiveMessage,
    closeSnackbar: closeExportSnackbar,
    retryLast: retryExport,
  } = useExport();
  const isDraftExport = overallStatus === 'Draft' || overallStatus === 'FormCompleted';

  const handleDownloadExcel = () =>
    runExport(() => exportService.downloadSupplierExcel(), 'Excel downloaded');

  const handleDownloadPdf = () =>
    runExport(async () => {
      const data = await loadSupplierPrintData({
        supplierCode: form?.supplierCode ?? '',
        supplierName: form?.supplierName ?? '',
        submittedAt: form?.submittedAt ?? undefined,
        submissionReference: form?.submissionReference ?? undefined,
      });
      downloadKycDocument(data);
    }, 'PDF downloaded');

  const submitLabel = isResubmission ? 'Resubmit Form' : 'Submit Form';
  const tooltip = buildSubmitTooltip(
    missingSections.map((m) => m.title),
    canSubmit,
    isResubmission,
  );

  const handleOpenMissing = (event: MouseEvent<HTMLButtonElement>) => {
    if (isMobile) {
      setDrawerOpen(true);
    } else {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleCloseMissing = () => {
    setAnchorEl(null);
    setDrawerOpen(false);
  };

  const handleSelectMissing = (code: SectionCode, field?: string) => {
    handleCloseMissing();
    if (onJumpToSection) {
      onJumpToSection(code, field);
    } else {
      navigateToSection(code, field);
    }
  };

  const popoverOpen = Boolean(anchorEl);

  return (
    <Paper
      elevation={0}
      data-testid="form-sticky-header"
      className="no-print"
      sx={{
        position: 'sticky',
        top: 'var(--supplier-appbar-height, 64px)',
        zIndex: (t) => t.zIndex.appBar - 1,
        mb: 3,
        px: { xs: 2, sm: 2.5 },
        py: 1.5,
        borderRadius: 3,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: (t) => t.shadows[1],
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 3 }, flexWrap: 'wrap' }}>
        <Box sx={{ minWidth: 0, flex: '1 1 200px' }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            Supplier ID <strong>{form?.supplierCode}</strong>
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap title={form?.supplierName}>
            {form?.supplierName}
          </Typography>
        </Box>

        <Box sx={{ flex: '2 1 220px' }}>
          <FormProgressBar percent={completionPercent} completedCount={completedCount} totalSections={totalSections} />
        </Box>

        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' }}>
          <StatusChip status={overallStatus} />
          <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', lg: 'block' } }}>
            {completedCount} of {totalSections} sections complete
          </Typography>

          <ExportButton
            label="Download"
            onExcel={handleDownloadExcel}
            onPdf={handleDownloadPdf}
            loading={isExporting}
            size="small"
            variant="outlined"
            compactOnMobile
            tooltip={
              isDraftExport
                ? 'Draft - not yet submitted. The file will be marked as a draft.'
                : undefined
            }
            dataTestId="form-header-export-btn"
            snackbar={exportSnackbar}
            liveMessage={exportLiveMessage}
            onCloseSnackbar={closeExportSnackbar}
            onRetry={retryExport}
          />

          {!isLocked && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 40 }}>
              {loading && !report ? (
                <Skeleton variant="rounded" width={140} height={36} sx={{ borderRadius: 1.5 }} />
              ) : canSubmit ? (
                <Chip
                  icon={<CheckCircleIcon />}
                  label="Ready to submit"
                  color="success"
                  size="small"
                  variant="outlined"
                  data-testid="ready-to-submit-chip"
                  sx={{ fontWeight: 700 }}
                />
              ) : (
                <Badge
                  badgeContent={missingCount}
                  color="warning"
                  max={99}
                  invisible={missingCount === 0}
                >
                  <Button
                    variant="outlined"
                    color="inherit"
                    size="small"
                    startIcon={<InfoOutlinedIcon />}
                    onClick={handleOpenMissing}
                    aria-haspopup="true"
                    aria-expanded={popoverOpen || drawerOpen}
                    data-testid="what-is-missing-btn"
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    What is missing?
                  </Button>
                </Badge>
              )}

              <Tooltip title={tooltip} arrow describeChild>
                <span tabIndex={canSubmit ? -1 : 0} data-testid="submit-wrapper" aria-label={tooltip}>
                  <Button
                    variant="contained"
                    color="primary"
                    endIcon={<SendIcon />}
                    disabled={!canSubmit || isSubmitting}
                    aria-disabled={!canSubmit || isSubmitting}
                    onClick={onOpenSubmitDialog}
                    data-testid="header-submit-btn"
                    sx={{
                      minWidth: 148,
                      whiteSpace: 'nowrap',
                      ...(canSubmit && !reduceMotion
                        ? {
                            animation: `${readyPulse} 2.2s ease-in-out 2`,
                            color: 'primary.contrastText',
                          }
                        : {}),
                    }}
                  >
                    {submitLabel}
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          )}
        </Stack>
      </Box>

      {/* Desktop Popover for Missing Items */}
      <Popover
        open={popoverOpen}
        anchorEl={anchorEl}
        onClose={handleCloseMissing}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: 380,
              maxWidth: '92vw',
              maxHeight: 440,
              borderRadius: 2.5,
              mt: 1,
              border: 1,
              borderColor: 'divider',
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Items remaining before submission
          </Typography>
          <IconButton size="small" onClick={handleCloseMissing} aria-label="Close missing items list">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
        <Box sx={{ overflowY: 'auto', maxHeight: 370 }}>
          <MissingItemsList report={report} onSelect={handleSelectMissing} autoFocusFirst />
        </Box>
      </Popover>

      {/* Mobile Drawer for Missing Items */}
      <Drawer
        anchor="bottom"
        open={drawerOpen}
        onClose={handleCloseMissing}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 16,
              borderTopRightRadius: 16,
              maxHeight: '75vh',
            },
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Items remaining before submission
          </Typography>
          <IconButton size="small" onClick={handleCloseMissing} aria-label="Close missing items drawer">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
        <Box sx={{ overflowY: 'auto', pb: 2 }}>
          <MissingItemsList report={report} onSelect={handleSelectMissing} autoFocusFirst />
        </Box>
      </Drawer>
    </Paper>
  );
}
