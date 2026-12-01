import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ViewHeadlineIcon from '@mui/icons-material/ViewHeadline';
import ViewStreamIcon from '@mui/icons-material/ViewStream';
import EmptyState from './EmptyState';
import LoadingState from './LoadingState';

export interface DataTableColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  minWidth?: number;
  render: (row: T) => React.ReactNode;
  hideOnMobileCard?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  stickyHeader?: boolean;
  maxHeight?: number | string;
  showDensityToggle?: boolean;
  defaultDensity?: 'comfortable' | 'compact';
  ariaLabel?: string;
  footer?: React.ReactNode;
  getRowSx?: (row: T) => Record<string, unknown> | undefined;
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription,
  emptyAction,
  stickyHeader = true,
  maxHeight,
  showDensityToggle = true,
  defaultDensity = 'comfortable',
  ariaLabel = 'Data table',
  footer,
  getRowSx,
}: DataTableProps<T>) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [density, setDensity] = useState<'comfortable' | 'compact'>(defaultDensity);

  if (loading) {
    return (
      <Paper variant="outlined">
        <LoadingState variant="table" rows={5} />
      </Paper>
    );
  }

  if (rows.length === 0) {
    return (
      <Paper variant="outlined">
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      {showDensityToggle && !isMobile && (
        <Box
          sx={{
            px: 2,
            py: 1,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Density
          </Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={density}
            onChange={(_, val) => {
              if (val) setDensity(val);
            }}
            aria-label="Table row density"
          >
            <ToggleButton value="comfortable" aria-label="Comfortable density">
              <Tooltip title="Comfortable">
                <ViewStreamIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="compact" aria-label="Compact density">
              <Tooltip title="Compact">
                <ViewHeadlineIcon fontSize="small" />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      )}

      {isMobile ? (
        <Stack spacing={1.5} sx={{ p: 1.5 }} data-testid="datatable-mobile-cards">
          {rows.map((row) => (
            <Card key={getRowKey(row)} variant="outlined" sx={getRowSx?.(row)}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack spacing={1} divider={<Divider flexItem />}>
                  {columns
                    .filter((c) => !c.hideOnMobileCard)
                    .map((col) => (
                      <Box
                        key={col.id}
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1.5,
                        }}
                      >
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          {col.label}
                        </Typography>
                        <Box sx={{ textAlign: 'right', minWidth: 0 }}>{col.render(row)}</Box>
                      </Box>
                    ))}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : (
        <TableContainer sx={{ maxHeight, overflowX: 'auto' }}>
          <Table
            stickyHeader={stickyHeader}
            size={density === 'compact' ? 'small' : 'medium'}
            aria-label={ariaLabel}
          >
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell
                    key={col.id}
                    align={col.align ?? 'left'}
                    style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                  >
                    {col.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow hover key={getRowKey(row)} sx={getRowSx?.(row)}>
                  {columns.map((col) => (
                    <TableCell key={col.id} align={col.align ?? 'left'}>
                      {col.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {footer}
    </Paper>
  );
}

export default DataTable;
