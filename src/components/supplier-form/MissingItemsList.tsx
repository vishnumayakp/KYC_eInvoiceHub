import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import {
  Box,
  Chip,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { isSectionCode, type SectionCode } from '../../types/supplierForm';
import type { SubmissionReport } from '../../types/submission';

export interface MissingListEntry {
  key: string;
  group: 'sections' | 'documents' | 'crossSection';
  sectionCode: SectionCode;
  field?: string;
  badge: string;
  primary: string;
  secondary?: string;
}

interface MissingItemsListProps {
  report: SubmissionReport | null;
  onSelect: (sectionCode: SectionCode, focusField?: string) => void;
  autoFocusFirst?: boolean;
}

function resolveCrossSectionCode(section?: string): SectionCode {
  if (!section) return 'A1';
  const normalized = section.trim().toUpperCase();
  if (isSectionCode(normalized)) return normalized;
  if (normalized.includes('A3')) return 'A3';
  if (normalized.includes('A2')) return 'A2';
  if (normalized.includes('A1')) return 'A1';
  if (normalized.includes('E')) return 'E';
  if (normalized.includes('D')) return 'D';
  if (normalized.includes('F')) return 'F';
  if (normalized.includes('G')) return 'G';
  if (normalized.includes('H')) return 'H';
  return 'A1';
}

export default function MissingItemsList({
  report,
  onSelect,
  autoFocusFirst = false,
}: MissingItemsListProps) {
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

  const { sectionEntries, documentEntries, crossSectionEntries, allEntries } = useMemo(() => {
    const sections: MissingListEntry[] = [];
    const documents: MissingListEntry[] = [];
    const crossSection: MissingListEntry[] = [];

    if (report) {
      for (const sec of report.sections) {
        if (sec.isComplete) continue;
        // Section G missing documents are listed under Missing Documents when present
        if (sec.sectionCode === 'G' && report.missingDocuments.length > 0) continue;

        const firstErr = sec.errors[0];
        const summaryMsg =
          sec.errors.length > 1
            ? `${firstErr.message} (+${sec.errors.length - 1} more)`
            : firstErr?.message ?? `${sec.title} is incomplete.`;

        sections.push({
          key: `sec-${sec.sectionCode}`,
          group: 'sections',
          sectionCode: sec.sectionCode,
          field: firstErr?.field,
          badge: sec.sectionCode,
          primary: sec.title,
          secondary: summaryMsg,
        });
      }

      for (const doc of report.missingDocuments) {
        documents.push({
          key: `doc-${doc.code}`,
          group: 'documents',
          sectionCode: 'G',
          field: doc.code,
          badge: 'G',
          primary: doc.title,
          secondary: 'Required document not uploaded',
        });
      }

      report.crossSectionErrors.forEach((err, idx) => {
        const target = resolveCrossSectionCode(err.section);
        crossSection.push({
          key: `cross-${idx}-${err.field}`,
          group: 'crossSection',
          sectionCode: target,
          field: err.field,
          badge: target,
          primary: err.message,
          secondary: `Cross-section check (${target})`,
        });
      });
    }

    return {
      sectionEntries: sections,
      documentEntries: documents,
      crossSectionEntries: crossSection,
      allEntries: [...sections, ...documents, ...crossSection],
    };
  }, [report]);

  useEffect(() => {
    if (autoFocusFirst && allEntries.length > 0) {
      itemRefs.current[0]?.focus();
    }
  }, [autoFocusFirst, allEntries.length]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, flatIndex: number) => {
    let next = flatIndex;
    if (event.key === 'ArrowDown') {
      next = Math.min(allEntries.length - 1, flatIndex + 1);
    } else if (event.key === 'ArrowUp') {
      next = Math.max(0, flatIndex - 1);
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = allEntries.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    itemRefs.current[next]?.focus();
  };

  if (allEntries.length === 0) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          All required sections and documents are complete.
        </Typography>
      </Box>
    );
  }

  let runningIndex = 0;

  const renderGroup = (
    title: string,
    entries: MissingListEntry[],
    icon: React.ReactNode,
    showDividerBefore: boolean,
  ) => {
    if (entries.length === 0) return null;
    return (
      <Box key={title}>
        {showDividerBefore && <Divider sx={{ my: 1 }} />}
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ px: 2, pt: 1, pb: 0.5, display: 'block', fontWeight: 700, letterSpacing: '0.06em' }}
        >
          {title} ({entries.length})
        </Typography>
        <List dense disablePadding>
          {entries.map((entry) => {
            const idx = runningIndex++;
            return (
              <ListItemButton
                key={entry.key}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={() => onSelect(entry.sectionCode, entry.field)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                data-testid={`missing-item-${entry.key}`}
                sx={{
                  px: 2,
                  py: 1,
                  borderRadius: 1.5,
                  mx: 0.5,
                  '&.Mui-focusVisible': {
                    outline: 2,
                    outlineColor: 'primary.main',
                    outlineStyle: 'solid',
                    outlineOffset: -2,
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}>{icon}</ListItemIcon>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={entry.badge}
                        size="small"
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
                      />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {entry.primary}
                      </Typography>
                    </Box>
                  }
                  secondary={entry.secondary}
                  slotProps={{ secondary: { variant: 'caption', color: 'text.secondary' } }}
                />
                <ArrowForwardIosIcon sx={{ fontSize: 12, color: 'text.secondary', ml: 1 }} aria-hidden />
              </ListItemButton>
            );
          })}
        </List>
      </Box>
    );
  };

  return (
    <Box data-testid="missing-items-list" sx={{ py: 0.5 }}>
      {renderGroup(
        'Incomplete sections',
        sectionEntries,
        <WarningAmberIcon fontSize="small" color="error" aria-hidden />,
        false,
      )}
      {renderGroup(
        'Missing documents',
        documentEntries,
        <DescriptionOutlinedIcon fontSize="small" color="warning" aria-hidden />,
        sectionEntries.length > 0,
      )}
      {renderGroup(
        'Cross-section issues',
        crossSectionEntries,
        <WarningAmberIcon fontSize="small" color="error" aria-hidden />,
        sectionEntries.length > 0 || documentEntries.length > 0,
      )}
    </Box>
  );
}
