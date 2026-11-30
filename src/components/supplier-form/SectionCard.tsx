import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SaveIcon from '@mui/icons-material/Save';
import type { SectionCode, SectionDisplayStatus } from '../../types/supplierForm';
import { getSectionDefinition, getSectionIndex } from '../../constants/formSections';
import SectionStatusBadge from './SectionStatusBadge';

export interface SectionCardProps {
  code: SectionCode;
  status: SectionDisplayStatus;
  lastSavedAt: string | null;
  readOnly?: boolean;
  isDirty?: boolean;
  saving?: boolean;
  onSave?: () => void;
  children: ReactNode;
}

export const formatSavedTime = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';

/** Shared wrapper used by every form section. */
export default function SectionCard({
  code,
  status,
  lastSavedAt,
  readOnly = false,
  isDirty = false,
  saving = false,
  onSave,
  children,
}: SectionCardProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [expanded, setExpanded] = useState(true);
  const def = getSectionDefinition(code);
  const Icon = def.icon;
  const number = getSectionIndex(code) + 1;
  const contentId = `section-${code}-content`;

  return (
    <Card variant="outlined" component="section" aria-labelledby={`section-${code}-title`} data-testid={`section-card-${code}`}>
      <CardContent sx={{ p: { xs: 2, sm: 3 }, '&:last-child': { pb: { xs: 2, sm: 3 } } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'action.selected',
              color: 'primary.main',
            }}
            aria-hidden
          >
            <Icon />
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
              <Chip label={`${number} · ${def.label}`} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
              <SectionStatusBadge status={isDirty ? 'Unsaved' : status} />
              {readOnly && <Chip icon={<LockOutlinedIcon />} label="Locked" size="small" color="secondary" variant="outlined" />}
            </Stack>
            <Typography id={`section-${code}-title`} variant="h6" component="h2" sx={{ fontWeight: 700, mt: 1 }}>
              {def.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {def.description}
            </Typography>
          </Box>
          {isMobile && (
            <IconButton
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? `Collapse ${def.title}` : `Expand ${def.title}`}
              aria-expanded={expanded}
              aria-controls={contentId}
              sx={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: theme.transitions.create('transform') }}
            >
              <ExpandMoreIcon />
            </IconButton>
          )}
        </Box>

        <Collapse in={!isMobile || expanded} id={contentId}>
          <Box sx={{ mt: 2.5 }}>{children}</Box>

          {onSave && (
            <>
              <Divider sx={{ my: 2.5 }} />

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Last saved {formatSavedTime(lastSavedAt)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    <Box component="span" sx={{ color: 'error.main', fontWeight: 700 }}>
                      *
                    </Box>{' '}
                    mandatory
                  </Typography>
                </Box>
                {!readOnly && (
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={onSave}
                    disabled={!isDirty || saving}
                  >
                    Save Section
                  </Button>
                )}
              </Box>
            </>
          )}
        </Collapse>
      </CardContent>
    </Card>
  );
}
