import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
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
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import EditIcon from '@mui/icons-material/Edit';
import LockResetIcon from '@mui/icons-material/LockReset';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';
import AddUserDialog from '../../components/admin/users/AddUserDialog';
import EditUserDialog from '../../components/admin/users/EditUserDialog';
import ResetPasswordDialog from '../../components/admin/users/ResetPasswordDialog';
import { useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { adminUserService } from '../../services/adminUserService';
import { AdminUserApiError, type AdminUserItem } from '../../types/adminUser';

export default function UsersPage() {
  usePageTitle('Users | SupplierKYC Connect');
  const { username: currentUsername } = useAuth();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminUserItem | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminUserItem | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUserItem | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuUser, setMenuUser] = useState<AdminUserItem | null>(null);

  const [snackbar, setSnackbar] = useState<{ open: boolean; severity: 'success' | 'error'; message: string }>({
    open: false,
    severity: 'success',
    message: '',
  });
  const [liveMessage, setLiveMessage] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminUserService.getList({
        page: page + 1,
        pageSize,
        search: debouncedSearch || undefined,
        isActive: activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE',
      });
      setUsers(res.items);
      setTotalCount(res.totalCount);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load admin users.');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, activeFilter]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const announce = (severity: 'success' | 'error', message: string) => {
    setLiveMessage(message);
    setSnackbar({ open: true, severity, message });
  };

  const isCurrentUser = (u: AdminUserItem): boolean =>
    Boolean(currentUsername) && u.userName.toLowerCase() === currentUsername!.toLowerCase();

  const handleOpenMenu = (el: HTMLElement, user: AdminUserItem) => {
    setMenuAnchor(el);
    setMenuUser(user);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setMenuUser(null);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    setStatusBusy(true);
    const nextActive = !statusTarget.isActive;
    try {
      await adminUserService.updateStatus(statusTarget.id, nextActive);
      const msg = nextActive
        ? `Admin user "${statusTarget.userName}" activated.`
        : `Admin user "${statusTarget.userName}" deactivated.`;
      announce('success', msg);
      setStatusTarget(null);
      await fetchUsers();
    } catch (err: unknown) {
      const msg =
        err instanceof AdminUserApiError
          ? err.message
          : 'Failed to update admin user status.';
      announce('error', msg);
      setStatusTarget(null);
    } finally {
      setStatusBusy(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return 'Never';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
  };

  const menuIsSelf = menuUser ? isCurrentUser(menuUser) : false;

  return (
    <Box data-testid="admin-users-page">
      <PageHeader
        title="Users"
        subtitle="Create and manage admin portal accounts"
        actions={
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setAddOpen(true)}
            data-testid="add-user-btn"
          >
            Add User
          </Button>
        }
      />

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          {/* Toolbar */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ mb: 2.5, alignItems: { sm: 'center' } }}
          >
            <TextField
              size="small"
              placeholder="Search by user name or full name..."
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
                htmlInput: { 'aria-label': 'Search admin users' },
              }}
            />

            <FormControl size="small" sx={{ minWidth: 155 }}>
              <InputLabel id="admin-users-status-filter-label">Status</InputLabel>
              <Select
                labelId="admin-users-status-filter-label"
                label="Status"
                value={activeFilter}
                onChange={(e) => {
                  setActiveFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </Select>
            </FormControl>

            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={() => void fetchUsers()}
              disabled={loading}
              sx={{ minWidth: 100 }}
            >
              Refresh
            </Button>
          </Stack>

          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              action={
                <Button color="inherit" size="small" onClick={() => void fetchUsers()}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <Stack spacing={1.25} aria-busy="true" data-testid="users-loading">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} variant="rounded" height={48} sx={{ borderRadius: 1.5 }} />
              ))}
            </Stack>
          ) : users.length === 0 ? (
            <EmptyState
              title="No admin users found"
              description="Try adjusting your search or filter, or add a new admin user."
            />
          ) : (
            <>
              <TableContainer
                component={Paper}
                elevation={0}
                sx={{ border: 1, borderColor: 'divider', borderRadius: 2, overflowX: 'auto' }}
              >
                <Table size="small" aria-label="Admin portal users" data-testid="admin-users-table">
                  <TableHead sx={{ bgcolor: 'action.hover' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>User Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Full Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Created</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Last login</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((user) => {
                      const self = isCurrentUser(user);
                      return (
                        <TableRow key={user.id} hover data-testid={`admin-user-row-${user.id}`}>
                          <TableCell>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                                {user.userName}
                              </Typography>
                              {self && (
                                <Chip
                                  label="You"
                                  size="small"
                                  color="primary"
                                  variant="outlined"
                                  data-testid="current-user-chip"
                                  sx={{ height: 20, fontWeight: 700 }}
                                />
                              )}
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color={user.fullName ? 'text.primary' : 'text.secondary'}>
                              {user.fullName || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              icon={user.role === 'User' ? <VisibilityIcon /> : <AdminPanelSettingsIcon />}
                              label={user.role === 'User' ? 'User' : 'Admin'}
                              color={user.role === 'User' ? 'default' : 'primary'}
                              variant={user.role === 'User' ? 'outlined' : 'filled'}
                              data-testid={`user-role-chip-${user.id}`}
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              icon={user.isActive ? <CheckCircleIcon /> : <BlockOutlinedIcon />}
                              label={user.isActive ? 'Active' : 'Inactive'}
                              color={user.isActive ? 'success' : 'default'}
                              variant={user.isActive ? 'filled' : 'outlined'}
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(user.createdAt)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(user.lastLoginAt)}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <IconButton
                              size="small"
                              aria-label={`Actions for ${user.userName}`}
                              aria-haspopup="menu"
                              onClick={(e) => handleOpenMenu(e.currentTarget, user)}
                              data-testid={`user-actions-btn-${user.id}`}
                            >
                              <MoreVertIcon fontSize="small" />
                            </IconButton>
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
                onPageChange={(_, next) => setPage(next)}
                rowsPerPage={pageSize}
                onRowsPerPageChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
                rowsPerPageOptions={[10, 20, 50]}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Row Actions Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor && menuUser)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            const target = menuUser;
            handleCloseMenu();
            if (target) setEditTarget(target);
          }}
          data-testid="menu-edit-user"
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Edit User" />
        </MenuItem>

        <Tooltip
          title={menuIsSelf ? 'Use Change Password to update your own password.' : ''}
          placement="left"
        >
          <span>
            <MenuItem
              disabled={menuIsSelf}
              onClick={() => {
                const target = menuUser;
                handleCloseMenu();
                if (target) setResetTarget(target);
              }}
              data-testid="menu-reset-password"
            >
              <ListItemIcon>
                <LockResetIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Reset Password" />
            </MenuItem>
          </span>
        </Tooltip>

        <Tooltip
          title={menuIsSelf ? 'You cannot deactivate your own account.' : ''}
          placement="left"
        >
          <span>
            <MenuItem
              disabled={menuIsSelf}
              onClick={() => {
                const target = menuUser;
                handleCloseMenu();
                if (target) setStatusTarget(target);
              }}
              data-testid="menu-toggle-status"
            >
              <ListItemIcon>
                {menuUser?.isActive ? (
                  <BlockOutlinedIcon fontSize="small" color="error" />
                ) : (
                  <CheckCircleIcon fontSize="small" color="success" />
                )}
              </ListItemIcon>
              <ListItemText primary={menuUser?.isActive ? 'Deactivate' : 'Activate'} />
            </MenuItem>
          </span>
        </Tooltip>
      </Menu>

      {/* Add User Dialog */}
      <AddUserDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={(created) => {
          setAddOpen(false);
          announce('success', `Admin user "${created.userName}" created.`);
          void fetchUsers();
        }}
      />

      {/* Edit User Dialog */}
      <EditUserDialog
        open={Boolean(editTarget)}
        user={editTarget}
        isSelf={editTarget ? isCurrentUser(editTarget) : false}
        onClose={() => setEditTarget(null)}
        onSuccess={(updated) => {
          setEditTarget(null);
          announce('success', `Admin user "${updated.userName}" updated.`);
          void fetchUsers();
        }}
      />

      {/* Reset Password Dialog */}
      <ResetPasswordDialog
        open={Boolean(resetTarget)}
        user={resetTarget}
        onClose={() => setResetTarget(null)}
        onSuccess={(target) => {
          setResetTarget(null);
          announce('success', `Password reset for "${target.userName}".`);
        }}
      />

      {/* Activate / Deactivate Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.isActive ? 'Deactivate Admin User' : 'Activate Admin User'}
        description={
          statusTarget?.isActive
            ? `Deactivating "${statusTarget.userName}" will immediately revoke their access and prevent them from signing in. Their audit history will be preserved.`
            : `Activating "${statusTarget?.userName}" will allow them to sign in to the Admin Portal again.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        confirmColor={statusTarget?.isActive ? 'error' : 'primary'}
        loading={statusBusy}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void handleConfirmStatusChange()}
      />

      {/* Screen-reader live region */}
      <Box
        role="status"
        aria-live="polite"
        sx={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
        }}
      >
        {liveMessage}
      </Box>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
