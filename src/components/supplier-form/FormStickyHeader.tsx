import { Box, Button, Paper, Stack, Tooltip, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import StatusChip from '../common/StatusChip';
import { useSupplierFormContext } from '../../context/SupplierFormContext';
import FormProgressBar from './FormProgressBar';

export const buildSubmitTooltip = (missingTitles: string[]): string =>
  missingTitles.length > 0
    ? `Complete these sections first: ${missingTitles.join(', ')}`
    : 'Submission will be enabled in the next phase';

/** Sticky header that sits directly below the app bar. */
export default function FormStickyHeader() {
  const { form, overallStatus, completionPercent, completedCount, totalSections, missingSections } = useSupplierFormContext();
  const tooltip = buildSubmitTooltip(missingSections.map((m) => m.title));

  return (
    <Paper
      elevation={0}
      data-testid="form-sticky-header"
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

        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <StatusChip status={overallStatus} />
          <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', lg: 'block' } }}>
            {completedCount} of {totalSections} sections complete
          </Typography>
          <Tooltip title={tooltip} arrow describeChild>
            {/* span wrapper so the tooltip works on a disabled button */}
            <span tabIndex={0} data-testid="submit-wrapper" aria-label={tooltip}>
              <Button variant="contained" endIcon={<SendIcon />} disabled aria-disabled>
                Submit Form
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Box>
    </Paper>
  );
}
