import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import RateReviewIcon from '@mui/icons-material/RateReview';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PageHeader from '../../components/common/PageHeader';
import KpiCard from '../../components/common/KpiCard';
import StatusChip, { type SubmissionStatus } from '../../components/common/StatusChip';
import usePageTitle from '../../hooks/usePageTitle';

interface MockSupplierRow {
  supplierId: string;
  username: string;
  status: SubmissionStatus;
  lastUpdated: string;
}

const mockRecentSuppliers: MockSupplierRow[] = [
  {
    supplierId: 'SUP-2026-001',
    username: 'gulf_trading_llc',
    status: 'Approved',
    lastUpdated: '2026-11-26',
  },
  {
    supplierId: 'SUP-2026-002',
    username: 'al_madina_logistics',
    status: 'UnderAdminReview',
    lastUpdated: '2026-11-26',
  },
  {
    supplierId: 'SUP-2026-003',
    username: 'emirates_fresh_foods',
    status: 'FormSubmitted',
    lastUpdated: '2026-11-25',
  },
  {
    supplierId: 'SUP-2026-004',
    username: 'oasis_beverages',
    status: 'AdditionalInformationRequired',
    lastUpdated: '2026-11-24',
  },
  {
    supplierId: 'SUP-2026-005',
    username: 'falcon_packaging',
    status: 'Draft',
    lastUpdated: '2026-11-23',
  },
];

const statusDistribution = [
  { label: 'Approved', count: 18, total: 32, color: 'success' as const },
  { label: 'Under Review', count: 6, total: 32, color: 'warning' as const },
  { label: 'Submitted', count: 4, total: 32, color: 'primary' as const },
  { label: 'Action Required', count: 2, total: 32, color: 'error' as const },
  { label: 'Draft', count: 2, total: 32, color: 'info' as const },
];

export default function AdminDashboard() {
  usePageTitle('Dashboard');

  return (
    <Box>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of supplier onboarding and verification progress"
      />

      {/* KPI Cards Row */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Total Suppliers"
            value={32}
            color="primary"
            icon={<PeopleIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Active Suppliers"
            value={30}
            color="success"
            icon={<CheckCircleIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Pending Submissions"
            value={6}
            color="info"
            icon={<HourglassEmptyIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Under Review"
            value={6}
            color="warning"
            icon={<RateReviewIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Approved"
            value={18}
            color="success"
            icon={<VerifiedUserIcon fontSize="small" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <KpiCard
            label="Additional Info"
            value={2}
            color="error"
            icon={<WarningAmberIcon fontSize="small" />}
          />
        </Grid>
      </Grid>

      {/* Split Row: Recent Suppliers & Status Distribution */}
      <Grid container spacing={3}>
        {/* Recent Suppliers Table */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card variant="outlined">
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Recent Suppliers
                </Typography>
                <Chip label="Latest 5" size="small" variant="outlined" />
              </Box>

              <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: 'action.hover' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Supplier ID</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Username</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Last Updated</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {mockRecentSuppliers.map((row) => (
                      <TableRow key={row.supplierId} hover>
                        <TableCell sx={{ fontWeight: 600 }}>{row.supplierId}</TableCell>
                        <TableCell color="text.secondary">{row.username}</TableCell>
                        <TableCell>
                          <StatusChip status={row.status} />
                        </TableCell>
                        <TableCell color="text.secondary">{row.lastUpdated}</TableCell>
                        <TableCell align="right">
                          <Tooltip title="View dossier (Phase 11)">
                            <IconButton size="small" color="primary">
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Status Distribution Visual (Built with MUI components) */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Status Distribution
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Proportion of supplier records across verification stages.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
                {statusDistribution.map((item) => {
                  const percent = Math.round((item.count / item.total) * 100);
                  return (
                    <Box key={item.label}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {item.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          {item.count} ({percent}%)
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={percent}
                        color={item.color}
                        sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover' }}
                      />
                    </Box>
                  );
                })}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
