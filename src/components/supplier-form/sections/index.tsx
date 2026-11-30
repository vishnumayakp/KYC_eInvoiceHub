import type { ComponentType, ReactNode } from 'react';
import { Alert, Box, Chip, Grid, List, ListItem, ListItemText, Skeleton, Typography } from '@mui/material';
import ConstructionIcon from '@mui/icons-material/Construction';
import { DOCUMENT_CHECKLIST, getSectionDefinition } from '../../../constants/formSections';
import { useSupplierFormContext } from '../../../context/SupplierFormContext';
import type { SectionCode } from '../../../types/supplierForm';
import SectionCard from '../SectionCard';

/** Muted skeleton preview of the expected field layout. */
function FieldSkeletons({ count }: { count: number }) {
  return (
    <Grid container spacing={2} aria-hidden data-testid="field-skeletons">
      {Array.from({ length: count }, (_, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6 }}>
          <Skeleton variant="text" width="40%" sx={{ mb: 0.5 }} animation={false} />
          <Skeleton variant="rounded" height={40} animation={false} />
        </Grid>
      ))}
    </Grid>
  );
}

/** Placeholder body shared by every section until Phase 7 adds real fields. */
function SectionShell({ code, fieldCount, children }: { code: SectionCode; fieldCount: number; children?: ReactNode }) {
  const { sections, isLocked, isDirty } = useSupplierFormContext();
  const info = sections.find((s) => s.sectionCode === code);
  const def = getSectionDefinition(code);

  return (
    <SectionCard
      code={code}
      status={info?.status ?? 'NotStarted'}
      lastSavedAt={info?.lastSavedAt ?? null}
      readOnly={isLocked}
      isDirty={isDirty}
      /* onSave intentionally omitted: per-section save APIs arrive in Phase 7, so the button stays disabled. */
    >
      <Alert severity="info" variant="outlined" icon={<ConstructionIcon />} sx={{ mb: 2.5 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {def.title}
        </Typography>
        <Typography variant="body2">Fields will be added in the next phase.</Typography>
      </Alert>
      {children}
      <Box sx={{ opacity: 0.6 }}>
        <FieldSkeletons count={fieldCount} />
      </Box>
    </SectionCard>
  );
}

export const SectionHeader = () => <SectionShell code="HEADER" fieldCount={4} />;
export const SectionA1 = () => <SectionShell code="A1" fieldCount={8} />;
export const SectionA2 = () => <SectionShell code="A2" fieldCount={6} />;
export const SectionA3 = () => <SectionShell code="A3" fieldCount={6} />;
export const SectionB = () => <SectionShell code="B" fieldCount={6} />;
export const SectionC = () => <SectionShell code="C" fieldCount={4} />;
export const SectionD = () => <SectionShell code="D" fieldCount={6} />;
export const SectionE = () => <SectionShell code="E" fieldCount={4} />;
export const SectionF = () => <SectionShell code="F" fieldCount={4} />;

export const SectionG = () => (
  <SectionShell code="G" fieldCount={0}>
    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
      Document checklist (preview, upload opens in a later phase)
    </Typography>
    <List dense disablePadding aria-label="Document checklist" sx={{ mb: 1 }}>
      {DOCUMENT_CHECKLIST.map((doc) => (
        <ListItem
          key={doc.number}
          divider
          secondaryAction={
            <Chip
              size="small"
              label={doc.requirement}
              color={doc.requirement === 'Required' ? 'error' : 'default'}
              variant={doc.requirement === 'Required' ? 'filled' : 'outlined'}
            />
          }
          sx={{ pr: 14 }}
        >
          <ListItemText primary={`${doc.number}. ${doc.title}`} slotProps={{ primary: { variant: 'body2' } }} />
        </ListItem>
      ))}
    </List>
  </SectionShell>
);

export const SectionH = () => <SectionShell code="H" fieldCount={4} />;

/** Section I is internal (admin only) and intentionally has no supplier component. */
export const SECTION_COMPONENTS: Record<SectionCode, ComponentType> = {
  HEADER: SectionHeader,
  A1: SectionA1,
  A2: SectionA2,
  A3: SectionA3,
  B: SectionB,
  C: SectionC,
  D: SectionD,
  E: SectionE,
  F: SectionF,
  G: SectionG,
  H: SectionH,
};
