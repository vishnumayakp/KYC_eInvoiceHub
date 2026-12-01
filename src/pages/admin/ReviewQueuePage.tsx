import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import RefreshIcon from '@mui/icons-material/Refresh';
import ScheduleIcon from '@mui/icons-material/Schedule';
import SearchIcon from '@mui/icons-material/Search';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate, useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import usePageTitle from '../../hooks/usePageTitle';
import { adminVerificationService } from '../../services/adminVerificationService';
import {
  ATTENTION_DAYS_THRESHOLD,
  type ReviewQueueItem,
  type ReviewQueueQuery,
} from '../../types/adminReview';

const STATUS_CHIPS = [
  { value: '', label: 'All' },
  { value: 'FormSubmitted', label: 'Pending' },
  { value: 'UnderAdminReview', label: 'Under Review' },
  { value: 'AdditionalInformationRequired', label: 'Info Required' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
] as const;

export default function ReviewQueuePage() {
  usePageTitle('Review Queue');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = searchParams.get('status') ?? '';
  const urlSearch = searchParams.get('search') ?? '';
  const submittedFrom = searchParams.get('from') ?? '';
  const submittedTo = searchParams.get('to') ?? '';
  const sortBy = (searchParams.get('sortBy') as ReviewQueueQuery['sortBy']) || 'submittedAt';
  const sortDirection = (searchParams.get('sortDir') as ReviewQueueQuery['sortDirection']) || 'asc';
  const page = Math.max(0, Number(searchParams.get('page') ?? '1') - 1);
  const pageSize = Math.max(5, Number(searchParams.get('pageSize') ?? '20'));

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(updates)) {
        if (!v) next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.set('page', '1');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  // Debounce search input -> URL param
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== urlSearch) {
        updateParams({ search: searchInput.trim() || null }, true);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminVerificationService.getSubmittedQueue({
        status: statusFilter || undefined,
        search: urlSearch || undefined,
        submittedFrom: submittedFrom || undefined,
        submittedTo: submittedTo || undefined,
        sortBy,
        sortDirection,
        page: page + 1,
        pageSize,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load review queue.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, urlSearch, submittedFrom, submittedTo, sortBy, sortDirection, page, pageSize]);

  useEffect(() => {
    void fetchQueue();
  }, [fetchQueue]);

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
  };

  return (
    <Box>
      <PageHeader
        title="Review Queue"
        subtitle="Review submitted supplier KYC dossiers, verify documents, and complete Section I"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => void fetchQueue()}
            disabled={loading}
          >
            Refresh
          </Button>
        }
      />

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          {/* Status filter chips */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ mb: 2.5, flexWrap: 'wrap', rowGap: 1 }}
            role="group"
            aria-label="Filter by verification status"
          >
            {STATUS_CHIPS.map((chip) => {
              const selected = statusFilter === chip.value;
              return (
                <Chip
                  key={chip.label}
                  label={chip.label}
                  color={selected ? 'primary' : 'default'}
                  variant={selected ? 'filled' : 'outlined'}
                  onClick={() => updateParams({ status: chip.value || null }, true)}
                  data-testid={`status-filter-${chip.value || 'ALL'}`}
                  sx={{ fontWeight: selected ? 700 : 500 }}
                />
              );
            })}
          </Stack>

          {/* Search, date range, sort */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            sx={{ mb: 2.5, alignItems: { md: 'center' } }}
          >
            <TextField
              size="small"
              placeholder="Search supplier code or name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flex: '1 1 240px' }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                },
                htmlInput: { 'aria-label': 'Search review queue' },
              }}
            />

            <TextField
              size="small"
              type="date"
              label="Submitted from"
              value={submittedFrom}
              onChange={(e) => updateParams({ from: e.target.value || null }, true)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ minWidth: 155 }}
            />

            <TextField
              size="small"
              type="date"
              label="Submitted to"
              value={submittedTo}
              onChange={(e) => updateParams({ to: e.target.value || null }, true)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ minWidth: 155 }}
            />

            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel id="queue-sort-label">Sort by</InputLabel>
              <Select
                labelId="queue-sort-label"
                label="Sort by"
                value={`${sortBy}:${sortDirection}`}
                onChange={(e) => {
                  const [field, dir] = String(e.target.value).split(':');
                  updateParams({ sortBy: field, sortDir: dir }, true);
                }}
              >
                <MenuItem value="submittedAt:asc">Oldest submitted</MenuItem>
                <MenuItem value="submittedAt:desc">Newest submitted</MenuItem>
                <MenuItem value="supplierCode:asc">Supplier ID (A–Z)</MenuItem>
                <MenuItem value="supplierCode:desc">Supplier ID (Z–A)</MenuItem>
                <MenuItem value="status:asc">Status (A–Z)</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              action={
                <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void fetchQueue()}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <Stack spacing={1.25} data-testid="review-queue-loading">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} variant="rounded" height={52} sx={{ borderRadius: 1.5 }} />
              ))}
            </Stack>
          ) : items.length === 0 ? (
            <EmptyState
              title="No submissions match your filters"
              description="Try clearing your search or selecting a different status filter."
            />
          ) : (
            <>
              <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflowX: 'auto' }}>
                <Table stickyHeader size="small" data-testid="review-queue-table" aria-label="Submitted supplier review queue">
                  <TableHead>
                    <TableRow>
                      <TableCell>Supplier ID</TableCell>
                      <TableCell>Supplier Name</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Submitted At</TableCell>
                      <TableCell align="right">Days Waiting</TableCell>
                      <TableCell align="right">Risk Flags</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((item) => {
                      const isOverdue =
                        item.status === 'FormSubmitted' && item.daysWaiting > ATTENTION_DAYS_THRESHOLD;
                      return (
                        <TableRow
                          key={item.supplierId}
                          hover
                          data-testid={`queue-row-${item.supplierId}`}
                          sx={
                            isOverdue
                              ? { bgcolor: (t) => alpha(t.palette.warning.main, 0.06) }
                              : undefined
                          }
                        >
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {item.supplierCode}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {item.supplierName}
                            </Typography>
                            {item.submissionReference && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                {item.submissionReference}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <StatusChip status={item.status} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(item.submittedAt)}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              size="small"
                              icon={<ScheduleIcon />}
                              label={`${item.daysWaiting}d`}
                              color={isOverdue ? 'warning' : 'default'}
                              variant={isOverdue ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Tooltip title={`${item.riskFlagCount} High/Medium risk flag(s)`}>
                              <Chip
                                size="small"
                                icon={<WarningAmberIcon />}
                                label={item.riskFlagCount}
                                color={item.riskFlagCount > 0 ? 'error' : 'default'}
                                variant={item.riskFlagCount > 0 ? 'filled' : 'outlined'}
                              />
                            </Tooltip>
                          </TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="contained"
                              onClick={() => navigate(`/admin/reviews/${item.supplierId}`)}
                              data-testid={`queue-review-btn-${item.supplierId}`}
                            >
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={totalCount}
                page={page}
                onPageChange={(_, nextPage) => updateParams({ page: String(nextPage + 1) }, false)}
                rowsPerPage={pageSize}
                onRowsPerPageChange={(e) => updateParams({ pageSize: String(e.target.value) }, true)}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
