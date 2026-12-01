import { useRef, type KeyboardEvent } from 'react';
import { Box, ButtonBase, Chip, Paper, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import SaveIcon from '@mui/icons-material/Save';
import { FORM_SECTIONS } from '../../constants/formSections';
import type { SectionCode, SectionInfo, SectionStatus } from '../../types/supplierForm';
import { SECTION_STATUS_LABEL } from './SectionStatusBadge';

export function StepStatusIcon({ status, isLocked = false }: { status: SectionStatus; isLocked?: boolean }) {
  if (isLocked) return <LockOutlinedIcon fontSize="small" color="action" aria-hidden data-testid="step-lock-icon" />;
  if (status === 'Completed') return <CheckCircleIcon fontSize="small" color="success" aria-hidden />;
  if (status === 'Saved') return <SaveIcon fontSize="small" color="info" aria-hidden />;
  return <RadioButtonUncheckedIcon fontSize="small" sx={{ color: 'text.disabled' }} aria-hidden />;
}

interface SectionNavProps {
  sections: SectionInfo[];
  activeSection: SectionCode;
  onSelect: (code: SectionCode) => void;
  isLocked?: boolean;
}

/** Desktop: vertical stepper. Arrow keys / Home / End move between steps. */
export function SectionStepper({ sections, activeSection, onSelect, isLocked = false }: SectionNavProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const statusOf = (code: SectionCode): SectionStatus => sections.find((s) => s.sectionCode === code)?.status ?? 'NotStarted';

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(FORM_SECTIONS.length - 1, index + 1);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, index - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = FORM_SECTIONS.length - 1;
    else return;
    event.preventDefault();
    refs.current[next]?.focus();
    onSelect(FORM_SECTIONS[next].code);
  };

  return (
    <Paper variant="outlined" component="nav" aria-label="Form sections" sx={{ p: 1, borderRadius: 3 }}>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {FORM_SECTIONS.map((def, index) => {
          const active = def.code === activeSection;
          const status = statusOf(def.code);
          return (
            <Box component="li" key={def.code}>
              <ButtonBase
                ref={(el: HTMLButtonElement | null) => {
                  refs.current[index] = el;
                }}
                onClick={() => onSelect(def.code)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                aria-current={active ? 'step' : undefined}
                aria-label={`${def.label}: ${def.title}, ${SECTION_STATUS_LABEL[status]}`}
                data-testid={`step-${def.code}`}
                sx={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  gap: 1.25,
                  px: 1.5,
                  py: 1.1,
                  borderRadius: 2,
                  borderLeft: 3,
                  borderColor: active ? 'primary.main' : 'transparent',
                  bgcolor: active ? 'action.selected' : 'transparent',
                  transition: (t) => t.transitions.create(['background-color', 'border-color']),
                  '&:hover': { bgcolor: 'action.hover' },
                  '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineStyle: 'solid', outlineOffset: 1 },
                }}
              >
                <StepStatusIcon status={status} isLocked={isLocked} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', lineHeight: 1.2 }}>
                    {index + 1}. {def.label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: active ? 700 : 500, color: active ? 'primary.main' : 'text.primary' }} noWrap>
                    {def.title}
                  </Typography>
                </Box>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

/** Mobile: horizontally scrollable chip bar. */
export function MobileSectionSelector({ sections, activeSection, onSelect, isLocked = false }: SectionNavProps) {
  const statusOf = (code: SectionCode): SectionStatus => sections.find((s) => s.sectionCode === code)?.status ?? 'NotStarted';
  return (
    <Box
      component="nav"
      aria-label="Form sections (compact)"
      sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, scrollSnapType: 'x mandatory', '&::-webkit-scrollbar': { height: 4 } }}
    >
      {FORM_SECTIONS.map((def) => {
        const active = def.code === activeSection;
        return (
          <Chip
            key={def.code}
            icon={<StepStatusIcon status={statusOf(def.code)} isLocked={isLocked} />}
            label={def.label}
            onClick={() => onSelect(def.code)}
            color={active ? 'primary' : 'default'}
            variant={active ? 'filled' : 'outlined'}
            aria-current={active ? 'step' : undefined}
            aria-label={`${def.label}: ${def.title}`}
            sx={{ scrollSnapAlign: 'start', flexShrink: 0, fontWeight: 700 }}
          />
        );
      })}
    </Box>
  );
}
