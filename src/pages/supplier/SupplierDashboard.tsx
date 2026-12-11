import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EditNoteIcon from '@mui/icons-material/EditNote';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import SendIcon from '@mui/icons-material/Send';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import { ExportButton } from '../../components/common/ExportButton';
import ProgressRing from '../../components/supplier-form/ProgressRing';
import SectionStatusBadge from '../../components/supplier-form/SectionStatusBadge';
import { formatSavedTime } from '../../components/supplier-form/SectionCard';
import { FORM_SECTIONS } from '../../constants/formSections';
import usePageTitle from '../../hooks/usePageTitle';
import useSupplierForm from '../../hooks/useSupplierForm';
import { useExport } from '../../hooks/useExport';
import { exportService } from '../../services/exportService';
import { downloadKycDocument, loadSupplierPrintData } from '../../utils/kycPrintTemplate';
import type { OverallStatus, SectionCode, SectionInfo } from '../../types/supplierForm';

export const getCtaLabel = (
  isLocked: boolean,
  sections: SectionInfo[],
  overallStatus?: OverallStatus,
): string => {
  if (isLocked) return 'View Submitted Form';
  if (overallStatus === 'FormSubmitted' || overallStatus === 'UnderAdminReview') {
    return 'Edit Submitted Form';
  }
  return sections.every((s) => s.status === 'NotStarted') ? 'Start Filling Form' : 'Continue Filling Form';
};

const HOW_IT_WORKS = [
  { icon: EditNoteIcon, title: 'Fill each section', text: 'Work through the 11 sections in any order.' },
  { icon: SaveIcon, title: 'Save each section', text: 'Save a section at any time and come back later.' },
  { icon: SendIcon, title: 'Submit when complete', text: 'Once all sections are complete, submit for review.' },
];

export default function SupplierDashboard() {
  usePageTitle('My Dashboard');
  const navigate = useNavigate();
  const {
    loading,
    error,
    refresh,
    form,
    sections,
    overallStatus,
    completionPercent,
    completedCount,
    totalSections,
    isLocked,
    submissionReference,
    submittedAt,
    adminRemarks,
    firstIncompleteSection,
  } = useSupplierForm();

  const openSection = (code: SectionCode) => navigate(`/supplier/form#${code}`);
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
        supplierName: form?.supplierName ?? form?.username ?? '',
        submittedAt: submittedAt ?? undefined,
        submissionReference: submissionReference ?? undefined,
      });
      downloadKycDocument(data);
    }, 'PDF downloaded');

  const ctaLabel = getCtaLabel(isLocked, sections, overallStatus);
  const ctaTarget: SectionCode =
    isLocked || overallStatus === 'FormSubmitted' || overallStatus === 'UnderAdminReview'
      ? 'HEADER'
      : firstIncompleteSection;
  const lastLogin = form?.lastLoginAt ? new Date(form.lastLoginAt).toLocaleString() : 'First session';
  const formattedSubmittedAt = submittedAt
    ? (() => {
        const d = new Date(submittedAt);
        return Number.isNaN(d.getTime()) ? submittedAt : d.toLocaleString();
      })()
    : null;

  return (
    <Box>
      <PageHeader title="My Dashboard" subtitle="Track your KYC and e-Invoicing submission" />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void refresh()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {loading ? (
        <Box aria-busy="true" data-testid="dashboard-loading">
          <Skeleton variant="rounded" height={170} sx={{ borderRadius: 3, mb: 3 }} />
          <Skeleton variant="rounded" height={96} sx={{ borderRadius: 3, mb: 3 }} />
          <Grid container spacing={2}>
            {FORM_SECTIONS.map((s) => (
              <Grid key={s.code} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                <Skeleton variant="rounded" height={112} sx={{ borderRadius: 2 }} />
              </Grid>
            ))}
          </Grid>
        </Box>
      ) : (
        !error && (
          <>
            {/* Welcome banner */}
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2.5, sm: 3.5 },
                mb: 3,
                borderRadius: 3,
                background: (t) =>
                  `linear-gradient(135deg, ${alpha(t.palette.primary.main, 0.14)} 0%, ${alpha(t.palette.secondary.main, 0.08)} 60%, ${t.palette.background.paper} 100%)`,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="overline" sx={{ fontWeight: 700, color: 'secondary.main', letterSpacing: '0.1em' }}>
                    Supplier onboarding
                  </Typography>
                  <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
                    Welcome, {form?.username}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Supplier ID: <strong>{form?.supplierCode}</strong> &bull; Last login: {lastLogin}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      Status
                    </Typography>
                    <StatusChip status={overallStatus} size="medium" />
                    {submissionReference && (
                      <Chip
                        label={submissionReference}
                        size="small"
                        variant="outlined"
                        data-testid="dashboard-submission-reference"
                        sx={{ fontFamily: 'monospace', fontWeight: 700 }}
                      />
                    )}
                    {formattedSubmittedAt && (
                      <Typography variant="caption" color="text.secondary" data-testid="dashboard-submitted-at">
                        Submitted {formattedSubmittedAt}
                      </Typography>
                    )}
                  </Stack>
                </Box>
                <ProgressRing percent={completionPercent} />
              </Box>
            </Paper>

            {overallStatus === 'AdditionalInformationRequired' && (
              <Alert
                severity="warning"
                sx={{ mb: 3 }}
                data-testid="admin-remarks"
                action={
                  <Button color="inherit" size="small" onClick={() => openSection(firstIncompleteSection)}>
                    Review and update
                  </Button>
                }
              >
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  Additional information required
                </Typography>
                <Typography variant="body2">
                  {adminRemarks ?? 'Safari Hypermarket has requested more information. Please review and update your form.'}
                </Typography>
              </Alert>
            )}

            {/* Primary CTA */}
            <Card variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', p: { xs: 2.5, sm: 3 } }}>
                <Box>
                  <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                    Supplier KYC &amp; e-Invoicing Form
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {completedCount} of {totalSections} sections complete
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <ExportButton
                    label="Download my form"
                    onExcel={handleDownloadExcel}
                    onPdf={handleDownloadPdf}
                    loading={isExporting}
                    size="large"
                    variant="outlined"
                    tooltip={
                      isDraftExport
                        ? 'Draft - not yet submitted. The file will be marked as a draft.'
                        : undefined
                    }
                    dataTestId="dashboard-export-btn"
                    snackbar={exportSnackbar}
                    liveMessage={exportLiveMessage}
                    onCloseSnackbar={closeExportSnackbar}
                    onRetry={retryExport}
                  />
                  <Button
                    variant="contained"
                    size="large"
                    endIcon={isLocked ? <VisibilityIcon /> : <ArrowForwardIcon />}
                    onClick={() => openSection(ctaTarget)}
                    data-testid="primary-cta"
                  >
                    {ctaLabel}
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {/* Section grid */}
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
              Form sections
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }} data-testid="section-grid">
              {FORM_SECTIONS.map((def) => {
                const info = sections.find((s) => s.sectionCode === def.code);
                const Icon = def.icon;
                return (
                  <Grid key={def.code} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                    <Card variant="outlined" sx={{ height: '100%', borderRadius: 2 }} data-testid={`section-tile-${def.code}`}>
                      <CardActionArea
                        onClick={() => openSection(def.code)}
                        aria-label={`Open section ${def.label}: ${def.title}`}
                        sx={{ height: '100%', p: 2, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25, gap: 1 }}>
                          <Chip size="small" icon={<Icon />} label={def.label} variant="outlined" sx={{ fontWeight: 700 }} />
                          <SectionStatusBadge status={info?.status ?? 'NotStarted'} />
                        </Box>
                        <Typography variant="subtitle2" component="h3" sx={{ fontWeight: 700 }}>
                          {def.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 'auto', pt: 1 }}>
                          Last saved {formatSavedTime(info?.lastSavedAt ?? null)}
                        </Typography>
                      </CardActionArea>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>

            {/* How it works */}
            <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 3 }}>
              <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
                How it works
              </Typography>
              <Grid container spacing={2}>
                {HOW_IT_WORKS.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <Grid key={step.title} size={{ xs: 12, sm: 4 }}>
                      <Stack direction="row" spacing={1.5}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                          }}
                          aria-hidden
                        >
                          <Icon fontSize="small" />
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {i + 1}. {step.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {step.text}
                          </Typography>
                        </Box>
                      </Stack>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>
          </>
        )
      )}
    </Box>
  );
}
