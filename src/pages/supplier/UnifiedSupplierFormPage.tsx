import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Fade,
  Grid,
  Skeleton,
  Snackbar,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ViewDayIcon from '@mui/icons-material/ViewDay';
import ViewListIcon from '@mui/icons-material/ViewList';
import { useLocation, useNavigate } from 'react-router-dom';
import FormStickyHeader from '../../components/supplier-form/FormStickyHeader';
import ReviewSubmitDialog from '../../components/supplier-form/ReviewSubmitDialog';
import { MobileSectionSelector, SectionStepper } from '../../components/supplier-form/SectionNavigation';
import SubmissionSuccessScreen from '../../components/supplier-form/SubmissionSuccessScreen';
import {
  downloadKycDocument,
  loadSupplierPrintData,
  printKycDocument,
} from '../../utils/kycPrintTemplate';
import UnsavedChangesDialog from '../../components/supplier-form/UnsavedChangesDialog';
import FieldsPreview from '../../components/supplier-form/fields/FieldsPreview';
import { SECTION_COMPONENTS } from '../../components/supplier-form/sections';
import { FORM_SECTIONS, getSectionIndex } from '../../constants/formSections';
import { SupplierFormProvider } from '../../context/SupplierFormContext';
import usePageTitle from '../../hooks/usePageTitle';
import useSupplierForm from '../../hooks/useSupplierForm';
import useUnsavedChangesGuard from '../../hooks/useUnsavedChangesGuard';
import type { SubmitResponse } from '../../types/submission';
import { isSectionCode, type OverallStatus, type SectionCode } from '../../types/supplierForm';

const sectionFromHash = (hash: string): SectionCode | undefined => {
  const code = decodeURIComponent(hash.replace('#', '')).toUpperCase();
  return isSectionCode(code) ? code : undefined;
};

function formatSubmittedDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function buildLockedMessage(
  overallStatus: OverallStatus,
  submissionReference: string | null,
  submittedAt: string | null,
): string {
  const dateText = formatSubmittedDate(submittedAt);
  const hasRefOrDate = Boolean(submissionReference || dateText);

  if (!hasRefOrDate) {
    if (overallStatus === 'Approved') {
      return 'Your form has been approved and is locked.';
    }
    if (overallStatus === 'Rejected') {
      return 'Your submission has been closed and is locked.';
    }
    return 'Your form has been submitted and is locked while under review.';
  }

  const datePart = dateText ? `Your form was submitted on ${dateText}.` : 'Your form has been submitted.';
  const refPart = submissionReference ? ` Reference ${submissionReference}.` : '';

  if (overallStatus === 'Approved') {
    return `${datePart}${refPart} Your submission has been approved and is locked.`;
  }
  if (overallStatus === 'Rejected') {
    return `${datePart}${refPart} Your submission was not approved and is locked.`;
  }
  return `${datePart}${refPart} It is locked while under review.`;
}

/** The single unified supplier form: one page, one context, one header, sections inside. */
export default function UnifiedSupplierFormPage() {
  usePageTitle('Supplier KYC Form');
  const location = useLocation();
  const navigate = useNavigate();
  const hashSection = sectionFromHash(location.hash);

  const formState = useSupplierForm(hashSection);
  const {
    loading,
    error,
    refresh,
    activeSection,
    setActiveSection,
    overallStatus,
    isLocked,
    adminRemarks,
    submissionReference,
    submittedAt,
    sections,
    isDirty,
    setDirty,
    pendingFocusField,
    clearPendingFocusField,
  } = formState;

  const guard = useUnsavedChangesGuard(isDirty);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const contentRef = useRef<HTMLDivElement>(null);
  const [showAllSections, setShowAllSections] = useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    response: SubmitResponse;
    wasResubmission: boolean;
  } | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);

  // Follow external hash changes (e.g. dashboard card -> #E while already on the page).
  useEffect(() => {
    if (hashSection) setActiveSection(hashSection);
  }, [hashSection, setActiveSection]);

  // Best-effort focus on the first problem field after jumping from "What is missing?" or 400 report.
  useEffect(() => {
    if (!pendingFocusField) return;
    const timer = window.setTimeout(() => {
      const container = contentRef.current;
      if (container) {
        const escaped = pendingFocusField.replace(/"/g, '\\"');
        const target =
          container.querySelector<HTMLElement>(`[name="${escaped}"], [data-field="${escaped}"]`) ??
          container.querySelector<HTMLElement>('[aria-invalid="true"], input:not([disabled]), textarea:not([disabled]), button:not([disabled])');
        target?.focus();
      }
      clearPendingFocusField();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [activeSection, pendingFocusField, clearPendingFocusField]);

  const goTo = (code: SectionCode, focusField?: string) => {
    if (code === activeSection) {
      if (focusField) {
        formState.navigateToSection(code, focusField);
      }
      return;
    }
    guard.confirmNavigation(() => {
      setDirty(false);
      setShowAllSections(false);
      formState.navigateToSection(code, focusField);
      navigate({ hash: code }, { replace: true });
      contentRef.current?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  };

  const index = getSectionIndex(activeSection);
  const prev = index > 0 ? FORM_SECTIONS[index - 1] : null;
  const next = index < FORM_SECTIONS.length - 1 ? FORM_SECTIONS[index + 1] : null;
  const ActiveSection = SECTION_COMPONENTS[activeSection];
  const showFieldsPreview = import.meta.env.DEV && new URLSearchParams(location.search).has('fieldsPreview');

  if (submittedState) {
    return (
      <SubmissionSuccessScreen
        submissionReference={submittedState.response.submissionReference}
        submittedAt={submittedState.response.submittedAt}
        wasResubmission={submittedState.wasResubmission}
        supplierName={formState.form?.supplierName ?? formState.form?.username ?? 'Supplier'}
        supplierCode={formState.form?.supplierCode ?? ''}
        sections={sections}
        onEditForm={() => setSubmittedState(null)}
      />
    );
  }

  if (loading && !formState.form) {
    return (
      <Box aria-busy="true" data-testid="form-loading">
        <Skeleton variant="rounded" height={88} sx={{ borderRadius: 3, mb: 3 }} />
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Skeleton variant="rounded" height={480} sx={{ borderRadius: 3 }} />
          </Grid>
          <Grid size={{ xs: 12, md: 9 }}>
            <Skeleton variant="rounded" height={420} sx={{ borderRadius: 3 }} />
          </Grid>
        </Grid>
      </Box>
    );
  }

  if (error && !formState.form) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void refresh()}>
            Retry
          </Button>
        }
      >
        {error}
      </Alert>
    );
  }

  return (
    <SupplierFormProvider value={formState}>
      <FormStickyHeader
        onOpenSubmitDialog={() => setSubmitDialogOpen(true)}
        onJumpToSection={goTo}
      />

      {isLocked && (
        <Alert
          severity={overallStatus === 'Approved' ? 'success' : overallStatus === 'Rejected' ? 'error' : 'info'}
          icon={<LockOutlinedIcon />}
          sx={{ mb: 3 }}
          data-testid="locked-alert"
          action={
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                startIcon={<PrintOutlinedIcon />}
                onClick={() => {
                  void loadSupplierPrintData({
                    supplierCode: formState.form?.supplierCode ?? '',
                    supplierName: formState.form?.supplierName ?? formState.form?.username ?? 'Supplier',
                    submittedAt,
                    submissionReference,
                  }).then((data) => printKycDocument(data));
                }}
              >
                Print Form
              </Button>
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                startIcon={<DownloadOutlinedIcon />}
                onClick={() => {
                  void loadSupplierPrintData({
                    supplierCode: formState.form?.supplierCode ?? '',
                    supplierName: formState.form?.supplierName ?? formState.form?.username ?? 'Supplier',
                    submittedAt,
                    submissionReference,
                  }).then((data) => downloadKycDocument(data));
                }}
              >
                Download Form
              </Button>
            </Box>
          }
        >
          {buildLockedMessage(overallStatus, submissionReference, submittedAt)}
        </Alert>
      )}

      {!isLocked && (overallStatus === 'FormSubmitted' || overallStatus === 'UnderAdminReview') && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          data-testid="submitted-editable-banner"
          action={
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                startIcon={<PrintOutlinedIcon />}
                onClick={() => {
                  void loadSupplierPrintData({
                    supplierCode: formState.form?.supplierCode ?? '',
                    supplierName: formState.form?.supplierName ?? formState.form?.username ?? 'Supplier',
                    submittedAt,
                    submissionReference,
                  }).then((data) => printKycDocument(data));
                }}
              >
                Print Form
              </Button>
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                startIcon={<DownloadOutlinedIcon />}
                onClick={() => {
                  void loadSupplierPrintData({
                    supplierCode: formState.form?.supplierCode ?? '',
                    supplierName: formState.form?.supplierName ?? formState.form?.username ?? 'Supplier',
                    submittedAt,
                    submissionReference,
                  }).then((data) => downloadKycDocument(data));
                }}
              >
                Download Form
              </Button>
            </Box>
          }
        >
          {buildLockedMessage(overallStatus, submissionReference, submittedAt)} You can still edit any section and click{' '}
          <strong>Resubmit Form</strong> until Safari Hypermarket approves or rejects your application.
        </Alert>
      )}

      {overallStatus === 'AdditionalInformationRequired' && (
        <Alert severity="warning" sx={{ mb: 3 }} data-testid="resubmission-banner">
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
            Additional information required
          </Typography>
          {adminRemarks && (
            <Typography variant="body2" sx={{ mb: 0.5 }}>
              {adminRemarks}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary">
            Update the sections below and resubmit.
          </Typography>
        </Alert>
      )}

      <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }}>
        <MobileSectionSelector
          sections={sections}
          activeSection={activeSection}
          onSelect={(code) => goTo(code)}
          isLocked={isLocked}
        />
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ md: 4, lg: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ position: 'sticky', top: 'calc(var(--supplier-appbar-height, 64px) + 120px)' }}>
            <SectionStepper
              sections={sections}
              activeSection={activeSection}
              onSelect={(code) => goTo(code)}
              isLocked={isLocked}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 8, lg: 9 }}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={showAllSections ? <ViewDayIcon /> : <ViewListIcon />}
              onClick={() => setShowAllSections((prevMode) => !prevMode)}
            >
              {showAllSections ? 'Step-by-Step View' : 'Show All 11 Sections'}
            </Button>
          </Box>

          <Box ref={contentRef} sx={{ scrollMarginTop: 'calc(var(--supplier-appbar-height, 64px) + 120px)' }}>
            {showAllSections ? (
              <Stack spacing={3} data-testid="all-sections-view">
                {FORM_SECTIONS.map((sec) => {
                  const SectionComp = SECTION_COMPONENTS[sec.code];
                  return (
                    <Box key={sec.code} id={`section-anchor-${sec.code}`}>
                      <SectionComp />
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <Fade in key={activeSection} timeout={reduceMotion ? 0 : 250}>
                <Box data-testid="active-section" data-section={activeSection}>
                  <ActiveSection />
                </Box>
              </Fade>
            )}
          </Box>

          <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 2.5, gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBackIcon />}
              disabled={!prev}
              onClick={() => prev && goTo(prev.code)}
              aria-label={prev ? `Previous section: ${prev.title}` : 'No previous section'}
            >
              Previous
            </Button>
            <Button
              variant="outlined"
              endIcon={<ArrowForwardIcon />}
              disabled={!next}
              onClick={() => next && goTo(next.code)}
              aria-label={next ? `Next section: ${next.title}` : 'No next section'}
            >
              Next
            </Button>
          </Stack>

          {showFieldsPreview && <FieldsPreview />}
        </Grid>
      </Grid>

      <ReviewSubmitDialog
        open={submitDialogOpen}
        onClose={() => setSubmitDialogOpen(false)}
        onJumpToSection={goTo}
        onSubmitted={(response, wasResub) => setSubmittedState({ response, wasResubmission: wasResub })}
        onConflict={(msg) => setConflictMessage(msg)}
      />

      <UnsavedChangesDialog open={guard.dialogOpen} onStay={guard.cancel} onDiscard={guard.confirmDiscard} />

      <Snackbar
        open={Boolean(conflictMessage)}
        autoHideDuration={6000}
        onClose={() => setConflictMessage(null)}
        message={conflictMessage ?? ''}
      />
    </SupplierFormProvider>
  );
}
