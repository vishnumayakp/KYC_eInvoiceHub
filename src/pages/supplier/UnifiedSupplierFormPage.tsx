import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Fade, Grid, Skeleton, Stack, useMediaQuery } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewDayIcon from '@mui/icons-material/ViewDay';
import { useLocation, useNavigate } from 'react-router-dom';
import FormStickyHeader from '../../components/supplier-form/FormStickyHeader';
import { MobileSectionSelector, SectionStepper } from '../../components/supplier-form/SectionNavigation';
import UnsavedChangesDialog from '../../components/supplier-form/UnsavedChangesDialog';
import FieldsPreview from '../../components/supplier-form/fields/FieldsPreview';
import { SECTION_COMPONENTS } from '../../components/supplier-form/sections';
import { FORM_SECTIONS, getSectionIndex } from '../../constants/formSections';
import { SupplierFormProvider } from '../../context/SupplierFormContext';
import usePageTitle from '../../hooks/usePageTitle';
import useSupplierForm from '../../hooks/useSupplierForm';
import useUnsavedChangesGuard from '../../hooks/useUnsavedChangesGuard';
import { isSectionCode, type SectionCode } from '../../types/supplierForm';

const sectionFromHash = (hash: string): SectionCode | undefined => {
  const code = decodeURIComponent(hash.replace('#', '')).toUpperCase();
  return isSectionCode(code) ? code : undefined;
};

/** The single unified supplier form: one page, one context, one header, sections inside. */
export default function UnifiedSupplierFormPage() {
  usePageTitle('Supplier KYC Form');
  const location = useLocation();
  const navigate = useNavigate();
  const hashSection = sectionFromHash(location.hash);

  const formState = useSupplierForm(hashSection);
  const { loading, error, refresh, activeSection, setActiveSection, isLocked, sections, isDirty, setDirty } = formState;
  const guard = useUnsavedChangesGuard(isDirty);
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const contentRef = useRef<HTMLDivElement>(null);
  const [showAllSections, setShowAllSections] = useState(false);

  // Follow external hash changes (e.g. dashboard card -> #E while already on the page).
  useEffect(() => {
    if (hashSection) setActiveSection(hashSection);
  }, [hashSection, setActiveSection]);

  const goTo = (code: SectionCode) => {
    if (code === activeSection) return;
    guard.confirmNavigation(() => {
      setDirty(false);
      setActiveSection(code);
      navigate({ hash: code }, { replace: true });
      contentRef.current?.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  };

  const index = getSectionIndex(activeSection);
  const prev = index > 0 ? FORM_SECTIONS[index - 1] : null;
  const next = index < FORM_SECTIONS.length - 1 ? FORM_SECTIONS[index + 1] : null;
  const ActiveSection = SECTION_COMPONENTS[activeSection];
  const showFieldsPreview = import.meta.env.DEV && new URLSearchParams(location.search).has('fieldsPreview');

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
      <FormStickyHeader />

      {isLocked && (
        <Alert severity="info" icon={<LockOutlinedIcon />} sx={{ mb: 3 }} data-testid="locked-alert">
          Your form has been submitted and is locked while under review.
        </Alert>
      )}

      <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }}>
        <MobileSectionSelector sections={sections} activeSection={activeSection} onSelect={goTo} />
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ md: 4, lg: 3 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ position: 'sticky', top: 'calc(var(--supplier-appbar-height, 64px) + 120px)' }}>
            <SectionStepper sections={sections} activeSection={activeSection} onSelect={goTo} />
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

      <UnsavedChangesDialog open={guard.dialogOpen} onStay={guard.cancel} onDiscard={guard.confirmDiscard} />
    </SupplierFormProvider>
  );
}
