import { useCallback, useEffect, useState } from 'react';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import PeopleIcon from '@mui/icons-material/People';
import RateReviewIcon from '@mui/icons-material/RateReview';
import RefreshIcon from '@mui/icons-material/Refresh';
import ScheduleIcon from '@mui/icons-material/Schedule';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import KpiCard from '../../components/common/KpiCard';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import usePageTitle from '../../hooks/usePageTitle';
import { usePermissions } from '../../auth/permissions';
import { adminVerificationService } from '../../services/adminVerificationService';
import {
  ATTENTION_DAYS_THRESHOLD,
  type AdminDashboardStats,
  type ReviewQueueItem,
} from '../../types/adminReview';

interface DistributionSegment {
  key: string;
  label: string;
  count: number;
  color: 'success' | 'warning' | 'info' | 'error' | 'primary' | 'secondary';
}

export default function AdminDashboard() {
  usePageTitle('Dashboard');
  const navigate = useNavigate();
  const { canReview } = usePermissions();

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [attentionItems, setAttentionItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (canReview) {
        const [statsRes, queueRes] = await Promise.all([
          adminVerificationService.getDashboardStats(),
          adminVerificationService.getSubmittedQueue({
            status: 'FormSubmitted',
            page: 1,
            pageSize: 5,
          }),
        ]);
        setStats(statsRes);
        setAttentionItems(queueRes.items);
      } else {
        const statsRes = await adminVerificationService.getDashboardStats();
        setStats(statsRes);
        setAttentionItems([]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [canReview]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const kpiCards = stats
    ? [
      {
        id: 'total',
        label: 'Total Suppliers',
        value: stats.total,
        color: 'primary' as const,
        icon: <PeopleIcon fontSize="small" />,
        to: '/admin/suppliers',
      },
      {
        id: 'active',
        label: 'Active',
        value: stats.active,
        color: 'success' as const,
        icon: <CheckCircleIcon fontSize="small" />,
        to: '/admin/suppliers',
      },
      {
        id: 'pending',
        label: 'Pending Submissions',
        value: stats.pendingSubmissions,
        color: 'info' as const,
        icon: <HourglassEmptyIcon fontSize="small" />,
        to: '/admin/reviews?status=FormSubmitted',
      },
      {
        id: 'under-review',
        label: 'Under Review',
        value: stats.underReview,
        color: 'warning' as const,
        icon: <RateReviewIcon fontSize="small" />,
        to: '/admin/reviews?status=UnderAdminReview',
      },
      {
        id: 'approved',
        label: 'Approved',
        value: stats.approved,
        color: 'success' as const,
        icon: <VerifiedUserIcon fontSize="small" />,
        to: '/admin/reviews?status=Approved',
      },
      {
        id: 'info-required',
        label: 'Additional Info Required',
        value: stats.additionalInfoRequired,
        color: 'warning' as const,
        icon: <WarningAmberIcon fontSize="small" />,
        to: '/admin/reviews?status=AdditionalInformationRequired',
      },
      {
        id: 'rejected',
        label: 'Rejected',
        value: stats.rejected,
        color: 'error' as const,
        icon: <BlockIcon fontSize="small" />,
        to: '/admin/reviews?status=Rejected',
      },
    ]
    : [];

  const distributionSegments: DistributionSegment[] = stats
    ? [
      { key: 'approved', label: 'Approved', count: stats.approved, color: 'success' },
      { key: 'underReview', label: 'Under Review', count: stats.underReview, color: 'warning' },
      { key: 'pending', label: 'Pending', count: stats.pendingSubmissions, color: 'info' },
      { key: 'info', label: 'Info Required', count: stats.additionalInfoRequired, color: 'secondary' },
      { key: 'rejected', label: 'Rejected', count: stats.rejected, color: 'error' },
    ]
    : [];

  const totalCategorized = distributionSegments.reduce((sum, seg) => sum + seg.count, 0);

  return (
    <Box>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of supplier onboarding and verification progress"
        actions={
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => void loadData()}
            disabled={loading}
          >
            Refresh
          </Button>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={() => void loadData()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* KPI Cards */}
      {loading ? (
        <Grid container spacing={2} sx={{ mb: 4 }} data-testid="admin-dashboard-loading">
          {Array.from({ length: 7 }).map((_, idx) => (
            <Grid key={idx} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
              <Skeleton variant="rounded" height={106} sx={{ borderRadius: 2.5 }} />
            </Grid>
          ))}
        </Grid>
      ) : (
        !error && (
          <Grid container spacing={2} sx={{ mb: 4 }} data-testid="admin-kpi-grid">
            {kpiCards.map((card) => {
              const isClickable = canReview || !card.to.startsWith('/admin/reviews');
              return (
                <Grid key={card.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                  {isClickable ? (
                    <CardActionArea
                      onClick={() => navigate(card.to)}
                      aria-label={`${card.label}: ${card.value}`}
                      data-testid={`kpi-card-${card.id}`}
                      sx={{ borderRadius: 2, height: '100%', display: 'block' }}
                    >
                      <KpiCard
                        label={card.label}
                        value={card.value}
                        color={card.color}
                        icon={card.icon}
                      />
                    </CardActionArea>
                  ) : (
                    <Box data-testid={`kpi-card-${card.id}`} sx={{ height: '100%' }}>
                      <KpiCard
                        label={card.label}
                        value={card.value}
                        color={card.color}
                        icon={card.icon}
                      />
                    </Box>
                  )}
                </Grid>
              );
            })}
          </Grid>
        )
      )}

      {/* Split Row: Needs Your Attention (Admin only) & Status Distribution */}
      {!loading && !error && stats && (
        <Grid container spacing={3}>
          {canReview && (
            <Grid size={{ xs: 12, lg: 8 }}>
            <Card variant="outlined" sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                  <Box>
                    <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                      Needs your attention
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Oldest pending submissions awaiting initial admin review
                      {stats.oldestPendingDays > 0 ? ` • Oldest waiting ${stats.oldestPendingDays} day(s)` : ''}
                    </Typography>
                  </Box>
                  <Button size="small" onClick={() => navigate('/admin/reviews?status=FormSubmitted')}>
                    View full queue
                  </Button>
                </Box>

                {attentionItems.length === 0 ? (
                  <EmptyState
                    title="No pending submissions"
                    description="All submitted supplier forms are either under review or processed."
                  />
                ) : (
                  <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
                    <Table size="small" data-testid="attention-table">
                      <TableHead sx={{ bgcolor: 'action.hover' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Supplier</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Waiting</TableCell>
                          <TableCell sx={{ fontWeight: 700 }} align="right">
                            Action
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {attentionItems.map((item) => {
                          const isOverdue = item.daysWaiting > ATTENTION_DAYS_THRESHOLD;
                          return (
                            <TableRow
                              key={item.supplierId}
                              hover
                              data-testid={`attention-row-${item.supplierId}`}
                              data-overdue={isOverdue ? 'true' : 'false'}
                              sx={
                                isOverdue
                                  ? {
                                    bgcolor: (t) => alpha(t.palette.warning.main, 0.08),
                                  }
                                  : undefined
                              }
                            >
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                  {item.supplierName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                                  {item.supplierCode}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <StatusChip status={item.status} />
                              </TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  icon={<ScheduleIcon />}
                                  label={`${item.daysWaiting}d`}
                                  color={isOverdue ? 'warning' : 'default'}
                                  variant={isOverdue ? 'filled' : 'outlined'}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => navigate(`/admin/reviews/${item.supplierId}`)}
                                  data-testid={`attention-review-btn-${item.supplierId}`}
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
                )}
              </CardContent>
            </Card>
          </Grid>
          )}

          {/* Status Distribution Segmented Bar */}
          <Grid size={{ xs: 12, lg: canReview ? 4 : 12 }}>
            <Card variant="outlined" sx={{ height: '100%', borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  Status Distribution
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  Submitted and reviewed supplier breakdown ({totalCategorized} total).
                </Typography>

                {/* Segmented progress bar */}
                <Box
                  role="img"
                  aria-label="Supplier verification status distribution"
                  data-testid="status-distribution-bar"
                  sx={{
                    display: 'flex',
                    height: 14,
                    borderRadius: 7,
                    overflow: 'hidden',
                    bgcolor: 'action.hover',
                    mb: 3,
                  }}
                >
                  {totalCategorized > 0 &&
                    distributionSegments.map((seg) => {
                      if (seg.count === 0) return null;
                      const pct = (seg.count / totalCategorized) * 100;
                      return (
                        <Tooltip key={seg.key} title={`${seg.label}: ${seg.count} (${Math.round(pct)}%)`}>
                          <Box
                            role="img"
                            sx={{
                              width: `${pct}%`,
                              bgcolor: `${seg.color}.main`,
                              transition: (t) => t.transitions.create('width'),
                            }}
                          />
                        </Tooltip>
                      );
                    })}
                </Box>

                {/* Legend */}
                <Stack spacing={1.5}>
                  {distributionSegments.map((seg) => {
                    const pct = totalCategorized > 0 ? Math.round((seg.count / totalCategorized) * 100) : 0;
                    return (
                      <Box
                        key={seg.key}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                      >
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: `${seg.color}.main`,
                              flexShrink: 0,
                            }}
                          />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {seg.label}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          {seg.count} ({pct}%)
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
