import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Snackbar,
  Stack,
  Switch,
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
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import RefreshIcon from '@mui/icons-material/Refresh';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import LockResetIcon from '@mui/icons-material/LockReset';
import SendIcon from '@mui/icons-material/Send';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Link as RouterLink } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import EmptyState from '../../components/common/EmptyState';
import AddSupplierDialog from '../../components/admin/AddSupplierDialog';
import EditSupplierDialog from '../../components/admin/EditSupplierDialog';
import CredentialsDialog from '../../components/admin/CredentialsDialog';
import ImportExcelDialog from '../../components/admin/ImportExcelDialog';
import usePageTitle from '../../hooks/usePageTitle';
import { usePermissions } from '../../auth/permissions';
import { adminSupplierService } from '../../services/adminSupplierService';
import type { CreatedCredentials, SupplierListItem } from '../../types/supplier';

type ActiveFilterValue = 'ALL' | 'ACTIVE' | 'INACTIVE';

interface ConfirmActionState {
  type: 'reset' | 'resend' | 'deactivate';
  supplier: SupplierListItem;
}

export default function SupplierManagement() {
  usePageTitle('Suppliers');
  const { canCreateSuppliers, canManageSuppliers, canReview } = usePermissions();

  // Filter & Pagination state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeFilter, setActiveFilter] = useState<ActiveFilterValue>('ALL');
  const [neverLoggedIn, setNeverLoggedIn] = useState(false);
  const [page, setPage] = useState(0); // 0-indexed for MUI TablePagination
  const [pageSize, setPageSize] = useState(10);

  // Data state
  const [suppliers, setSuppliers] = useState<SupplierListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Dialog & Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SupplierListItem | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<{
    open: boolean;
    data: CreatedCredentials | null;
    title: string;
  }>({
    open: false,
    data: null,
    title: 'Supplier Credentials',
  });
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Row Actions menu state
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuSupplier, setMenuSupplier] = useState<SupplierListItem | null>(null);

  // Feedback snackbar
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await adminSupplierService.getSuppliers({
        page: page + 1,
        pageSize,
        search: debouncedSearch || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        isActive:
          activeFilter === 'ACTIVE' ? true : activeFilter === 'INACTIVE' ? false : undefined,
        neverLoggedIn: neverLoggedIn ? true : undefined,
      });

      setSuppliers(result.items);
      setTotalCount(result.totalCount);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { code?: string; message?: string } } };
        if (axiosErr.response?.status === 403 || axiosErr.response?.data?.code === 'INSUFFICIENT_ROLE') {
          setError('You do not have permission to perform this action.');
        } else {
          setError(axiosErr.response?.data?.message || 'Failed to load suppliers list.');
        }
      } else {
        setError('Unable to reach server. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, statusFilter, activeFilter, neverLoggedIn]);

  useEffect(() => {
    void fetchSuppliers();
  }, [fetchSuppliers]);

  const handleOpenMenu = (event: MouseEvent<HTMLButtonElement>, supplier: SupplierListItem) => {
    setMenuAnchor(event.currentTarget);
    setMenuSupplier(supplier);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setMenuSupplier(null);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setActiveFilter('ALL');
    setNeverLoggedIn(false);
    setPage(0);
  };

  const handleToggleActive = async (supplier: SupplierListItem) => {
    if (supplier.isActive) {
      setConfirmAction({ type: 'deactivate', supplier });
      return;
    }

    // Activate directly
    await executeStatusUpdate(supplier.supplierId, true);
  };

  const executeStatusUpdate = async (supplierId: number, isActive: boolean) => {
    setTogglingId(supplierId);
    try {
      await adminSupplierService.updateSupplierStatus(supplierId, isActive);
      setSnackbarMessage(`Supplier account ${isActive ? 'activated' : 'deactivated'} successfully.`);
      await fetchSuppliers();
    } catch {
      setError(`Failed to ${isActive ? 'activate' : 'deactivate'} supplier account.`);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmProceed = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    setError(null);

    const { type, supplier } = confirmAction;

    try {
      if (type === 'deactivate') {
        await executeStatusUpdate(supplier.supplierId, false);
        setConfirmAction(null);
      } else if (type === 'reset') {
        const creds = await adminSupplierService.resetPassword(supplier.supplierId);
        setConfirmAction(null);
        setCredentialsModal({
          open: true,
          data: creds,
          title: 'Temporary Password Reset',
        });
        await fetchSuppliers();
      } else if (type === 'resend') {
        const creds = await adminSupplierService.resendCredentials(supplier.supplierId);
        setConfirmAction(null);
        setCredentialsModal({
          open: true,
          data: creds,
          title: 'Supplier Credentials Resent',
        });
        await fetchSuppliers();
      }
    } catch (err: unknown) {
      setConfirmAction(null);
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setError(axiosErr.response?.data?.message || 'Action failed. Please try again.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleManualAddSuccess = (credentials: CreatedCredentials) => {
    setAddOpen(false);
    setCredentialsModal({
      open: true,
      data: credentials,
      title: 'Supplier Account Created',
    });
    void fetchSuppliers();
  };

  const handleCredentialsClose = () => {
    setCredentialsModal({
      open: false,
      data: null,
      title: 'Supplier Credentials',
    });
  };

  const renderEmailStatusChip = (status: string) => {
    switch (status) {
      case 'Sent':
        return <Chip label="Sent" color="success" size="small" variant="outlined" />;
      case 'Failed':
        return <Chip label="Failed" color="error" size="small" variant="outlined" />;
      default:
        return <Chip label="Not Provided" color="default" size="small" variant="outlined" />;
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null;
    try {
      return new Intl.DateTimeFormat('en-AE', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'ALL' ||
    activeFilter !== 'ALL' ||
    neverLoggedIn;

  return (
    <Box>
      <PageHeader
        title="Suppliers"
        subtitle={
          canManageSuppliers
            ? 'Create, import and manage supplier accounts'
            : 'Add, import and view supplier accounts'
        }
        actions={
          canCreateSuppliers ? (
            <>
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => setAddOpen(true)}
              >
                Add Supplier
              </Button>
              <Button
                variant="outlined"
                startIcon={<UploadFileIcon />}
                onClick={() => setImportOpen(true)}
              >
                Import Excel
              </Button>
            </>
          ) : undefined
        }
      />

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          {/* Toolbar */}
          <Stack
            direction={{ xs: 'column', lg: 'row' }}
            spacing={2}
            sx={{ mb: 3, alignItems: { lg: 'center' } }}
          >
            <TextField
              size="small"
              placeholder="Search by Supplier ID, username or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flexGrow: 1, minWidth: { lg: 260 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ alignItems: { sm: 'center' }, flexWrap: 'wrap' }}
            >
              <FormControl size="small" sx={{ minWidth: 165 }}>
                <InputLabel id="supplier-status-filter-label">KYC Status</InputLabel>
                <Select
                  labelId="supplier-status-filter-label"
                  value={statusFilter}
                  label="KYC Status"
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="Draft">Draft</MenuItem>
                  <MenuItem value="FormCompleted">Form Completed</MenuItem>
                  <MenuItem value="FormSubmitted">Submitted</MenuItem>
                  <MenuItem value="UnderAdminReview">Under Review</MenuItem>
                  <MenuItem value="AdditionalInformationRequired">Action Required</MenuItem>
                  <MenuItem value="Approved">Approved</MenuItem>
                  <MenuItem value="Rejected">Rejected</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel id="supplier-active-filter-label">Account State</InputLabel>
                <Select
                  labelId="supplier-active-filter-label"
                  value={activeFilter}
                  label="Account State"
                  onChange={(e) => {
                    setActiveFilter(e.target.value as ActiveFilterValue);
                    setPage(0);
                  }}
                >
                  <MenuItem value="ALL">All Accounts</MenuItem>
                  <MenuItem value="ACTIVE">Active Only</MenuItem>
                  <MenuItem value="INACTIVE">Inactive Only</MenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch
                    checked={neverLoggedIn}
                    onChange={(e) => {
                      setNeverLoggedIn(e.target.checked);
                      setPage(0);
                    }}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                    Never logged in
                  </Typography>
                }
                sx={{ mr: 0 }}
              />

              <Tooltip title="Refresh supplier list">
                <span>
                  <IconButton
                    onClick={() => void fetchSuppliers()}
                    disabled={loading}
                    color="primary"
                    aria-label="Refresh supplier list"
                  >
                    <RefreshIcon />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          {error && (
            <Alert
              severity="error"
              sx={{ mb: 3 }}
              action={
                <Button color="inherit" size="small" onClick={() => void fetchSuppliers()}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {/* Table / Skeleton / Empty State */}
          {loading ? (
            <TableContainer component={Paper} elevation={0} sx={{ border: 1, borderColor: 'divider' }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'action.hover' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Supplier ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Username</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Credentials Email</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Last Login</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Active</TableCell>
                    {canManageSuppliers && (
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Actions
                      </TableCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton variant="text" width={100} /></TableCell>
                      <TableCell><Skeleton variant="text" width={150} /></TableCell>
                      <TableCell><Skeleton variant="text" width={160} /></TableCell>
                      <TableCell><Skeleton variant="rounded" width={85} height={24} /></TableCell>
                      <TableCell><Skeleton variant="rounded" width={90} height={24} /></TableCell>
                      <TableCell><Skeleton variant="text" width={110} /></TableCell>
                      <TableCell><Skeleton variant="rounded" width={40} height={24} /></TableCell>
                      {canManageSuppliers && (
                        <TableCell align="right"><Skeleton variant="circular" width={28} height={28} sx={{ ml: 'auto' }} /></TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : suppliers.length === 0 ? (
            <EmptyState
              title="No suppliers found"
              description={
                hasActiveFilters
                  ? 'No supplier records match your current search or filters.'
                  : 'Get started by adding a single supplier account or bulk importing via Excel.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outlined" size="small" onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                ) : canCreateSuppliers ? (
                  <Stack direction="row" spacing={1.5}>
                    <Button variant="contained" size="small" startIcon={<PersonAddIcon />} onClick={() => setAddOpen(true)}>
                      Add Supplier
                    </Button>
                    <Button variant="outlined" size="small" startIcon={<UploadFileIcon />} onClick={() => setImportOpen(true)}>
                      Import Excel
                    </Button>
                  </Stack>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableContainer
                component={Paper}
                elevation={0}
                sx={{ border: 1, borderColor: 'divider', overflowX: 'auto' }}
              >
                <Table size="small">
                  <TableHead sx={{ bgcolor: 'action.hover' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Supplier ID</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Username</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Credentials Email</TableCell>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Last Login</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Active</TableCell>
                      {canManageSuppliers && (
                        <TableCell sx={{ fontWeight: 700 }} align="right">
                          Actions
                        </TableCell>
                      )}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {suppliers.map((supplier) => (
                      <TableRow key={supplier.supplierId} hover>
                        <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                          {supplier.supplierCode}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{supplier.username}</TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>
                          {supplier.email || '—'}
                        </TableCell>
                        <TableCell>
                          <StatusChip status={supplier.overallStatus} />
                        </TableCell>
                        <TableCell>
                          {renderEmailStatusChip(supplier.credentialsEmailStatus)}
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {supplier.lastLoginAt ? (
                            formatDate(supplier.lastLoginAt)
                          ) : (
                            <Chip label="Never" size="small" variant="outlined" color="warning" />
                          )}
                        </TableCell>
                        <TableCell>
                          {canManageSuppliers ? (
                            <Switch
                              size="small"
                              checked={supplier.isActive}
                              disabled={togglingId === supplier.supplierId}
                              onChange={() => void handleToggleActive(supplier)}
                              slotProps={{ input: { 'aria-label': `Toggle active status for ${supplier.supplierCode}` } }}
                            />
                          ) : (
                            <Chip
                              size="small"
                              label={supplier.isActive ? 'Active' : 'Inactive'}
                              color={supplier.isActive ? 'success' : 'default'}
                              variant={supplier.isActive ? 'filled' : 'outlined'}
                              data-testid={`supplier-active-chip-${supplier.supplierId}`}
                            />
                          )}
                        </TableCell>
                        {canManageSuppliers && (
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                            {canReview && ['FormSubmitted', 'UnderAdminReview', 'AdditionalInformationRequired', 'Approved', 'Rejected'].includes(
                              supplier.overallStatus,
                            ) && (
                              <Button
                                component={RouterLink}
                                to={`/admin/reviews/${supplier.supplierId}`}
                                size="small"
                                variant="outlined"
                                data-testid={`supplier-review-shortcut-${supplier.supplierId}`}
                              >
                                Review
                              </Button>
                            )}
                            <IconButton
                              size="small"
                              onClick={(e) => handleOpenMenu(e, supplier)}
                              aria-label={`Actions for ${supplier.supplierCode}`}
                            >
                              <MoreVertIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={totalCount}
                page={page}
                onPageChange={(_, newPage) => setPage(newPage)}
                rowsPerPage={pageSize}
                onRowsPerPageChange={(e) => {
                  setPageSize(parseInt(e.target.value, 10));
                  setPage(0);
                }}
                rowsPerPageOptions={[10, 25, 50]}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Row Actions Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor && menuSupplier)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            if (menuSupplier) setEditTarget(menuSupplier);
            handleCloseMenu();
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit Details</ListItemText>
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuSupplier) setConfirmAction({ type: 'reset', supplier: menuSupplier });
            handleCloseMenu();
          }}
        >
          <ListItemIcon>
            <LockResetIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Reset Password</ListItemText>
        </MenuItem>

        <MenuItem
          disabled={Boolean(menuSupplier?.lastLoginAt)}
          onClick={() => {
            if (menuSupplier) setConfirmAction({ type: 'resend', supplier: menuSupplier });
            handleCloseMenu();
          }}
        >
          <ListItemIcon>
            <SendIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>
            Resend Credentials
            {menuSupplier?.lastLoginAt ? ' (Already logged in)' : ''}
          </ListItemText>
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuSupplier) {
              const target = menuSupplier;
              handleCloseMenu();
              void handleToggleActive(target);
            }
          }}
        >
          <ListItemIcon>
            {menuSupplier?.isActive ? (
              <BlockIcon fontSize="small" color="error" />
            ) : (
              <CheckCircleIcon fontSize="small" color="success" />
            )}
          </ListItemIcon>
          <ListItemText>
            {menuSupplier?.isActive ? 'Deactivate Account' : 'Activate Account'}
          </ListItemText>
        </MenuItem>
      </Menu>

      {/* Modals & Dialogs */}
      <AddSupplierDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={handleManualAddSuccess}
      />

      <EditSupplierDialog
        open={Boolean(editTarget)}
        supplier={editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={() => {
          setEditTarget(null);
          setSnackbarMessage('Supplier updated successfully.');
          void fetchSuppliers();
        }}
      />

      <CredentialsDialog
        open={credentialsModal.open}
        credentials={credentialsModal.data}
        title={credentialsModal.title}
        onClose={handleCredentialsClose}
      />

      <ImportExcelDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          void fetchSuppliers();
        }}
      />

      {/* Confirmation Dialog for Reset Password, Resend Credentials, and Deactivate */}
      <Dialog
        open={Boolean(confirmAction)}
        onClose={() => !confirmLoading && setConfirmAction(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          {confirmAction?.type === 'deactivate'
            ? 'Deactivate Supplier Account?'
            : confirmAction?.type === 'reset'
              ? 'Reset Temporary Password?'
              : 'Resend Supplier Credentials?'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {confirmAction?.type === 'deactivate' &&
              `Deactivating "${confirmAction.supplier.username}" (${confirmAction.supplier.supplierCode}) will prevent them from signing in until reactivated.`}
            {confirmAction?.type === 'reset' &&
              `This will generate a new 8-character temporary password for "${confirmAction.supplier.username}" (${confirmAction.supplier.supplierCode}) and require a password change at next login.`}
            {confirmAction?.type === 'resend' &&
              `This will generate a fresh temporary password for "${confirmAction.supplier.username}" (${confirmAction.supplier.supplierCode}) and attempt to send credentials via email${confirmAction.supplier.email ? ` (${confirmAction.supplier.email})` : ''}.`}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setConfirmAction(null)} disabled={confirmLoading} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={() => void handleConfirmProceed()}
            disabled={confirmLoading}
            variant="contained"
            color={confirmAction?.type === 'deactivate' ? 'error' : 'primary'}
          >
            {confirmLoading
              ? 'Processing...'
              : confirmAction?.type === 'deactivate'
                ? 'Deactivate'
                : confirmAction?.type === 'reset'
                  ? 'Reset Password'
                  : 'Resend Credentials'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(snackbarMessage)}
        autoHideDuration={3500}
        onClose={() => setSnackbarMessage(null)}
        message={snackbarMessage}
      />
    </Box>
  );
}
