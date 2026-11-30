import { useEffect, useState, type MouseEvent } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LogoutIcon from '@mui/icons-material/Logout';
import LockResetIcon from '@mui/icons-material/LockReset';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { authService, type ApiError } from '../services/authService';

export default function SupplierLayout() {
  const { logout, supplierCode, username, isDefaultPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState(false);

  // Idle warning dialog state
  const [idleWarningOpen, setIdleWarningOpen] = useState(false);

  // Expiry check (idle handling)
  useEffect(() => {
    const interval = setInterval(() => {
      const token = localStorage.getItem('auth_token');
      if (!token) return;
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload?.exp) {
          const timeLeftMs = payload.exp * 1000 - Date.now();
          if (timeLeftMs <= 0) {
            logout();
            navigate('/supplier/login?expired=true');
          } else if (timeLeftMs <= 2 * 60 * 1000) {
            // 2 minutes or less
            setIdleWarningOpen(true);
          }
        }
      } catch {
        // Ignored
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [logout, navigate]);

  const handleMenuOpen = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await authService.logout();
    logout();
    navigate('/supplier/login');
  };

  const handleOpenChangePassword = () => {
    handleMenuClose();
    setPwdError(null);
    setPwdSuccess(false);
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setChangePwdOpen(true);
  };

  const handleVoluntaryPasswordChange = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      setPwdError('All fields are required.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New passwords do not match.');
      return;
    }
    if (newPwd.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }

    setPwdSubmitting(true);
    setPwdError(null);

    try {
      await authService.changePassword({
        currentPassword: currentPwd,
        newPassword: newPwd,
        confirmPassword: confirmPwd,
      });

      setPwdSuccess(true);
      setTimeout(() => {
        setChangePwdOpen(false);
      }, 1500);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as {
          response?: { data?: ApiError & { errors?: Array<{ message: string }> } };
        };
        const msg =
          axiosErr.response?.data?.errors?.[0]?.message ||
          axiosErr.response?.data?.message ||
          'Failed to change password. Please check your current password.';
        setPwdError(msg);
      } else {
        setPwdError('Network error. Please try again.');
      }
    } finally {
      setPwdSubmitting(false);
    }
  };

  const isMinimalBar = isDefaultPassword || location.pathname === '/supplier/change-password';

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: 'background.default',
        // App bar height (Toolbar min-height + py 0.5) incl. notch safe area; used by the sticky form header.
        '--supplier-appbar-height': {
          xs: 'calc(64px + env(safe-area-inset-top, 0px))',
          sm: 'calc(72px + env(safe-area-inset-top, 0px))',
        },
      }}
    >
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          color: 'text.primary',
          pt: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: 0.5 }}>
            {/* Brand Logo & Name */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  bgcolor: 'secondary.main',
                  color: 'secondary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                }}
              >
                S
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                  SupplierKYC Connect
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Safari Hypermarket LLC
                </Typography>
              </Box>
            </Box>

            {/* Navigation Links - Hidden on minimal bar */}
            {!isMinimalBar && (
              <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
                <Button
                  component={RouterLink}
                  to="/supplier/dashboard"
                  startIcon={<DashboardIcon />}
                  variant={location.pathname === '/supplier/dashboard' ? 'contained' : 'text'}
                  color="primary"
                  size="small"
                >
                  My Dashboard
                </Button>
                <Button
                  component={RouterLink}
                  to="/supplier/form"
                  startIcon={<AssignmentIcon />}
                  variant={location.pathname === '/supplier/form' ? 'contained' : 'text'}
                  color="primary"
                  size="small"
                >
                  KYC &amp; e-Invoicing Form
                </Button>
              </Box>
            )}

            {/* Right actions: Supplier ID badge, Theme toggle, Profile menu */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              {supplierCode && (
                <Chip
                  label={supplierCode}
                  size="small"
                  variant="outlined"
                  color="secondary"
                  sx={{ display: { xs: 'none', sm: 'inline-flex' }, fontWeight: 700 }}
                />
              )}

              <ThemeToggle size="small" />

              {!isMinimalBar ? (
                <>
                  <IconButton
                    onClick={handleMenuOpen}
                    size="small"
                    aria-label="Supplier account settings"
                    aria-controls={Boolean(anchorEl) ? 'supplier-menu' : undefined}
                    aria-haspopup="true"
                    aria-expanded={Boolean(anchorEl) ? 'true' : undefined}
                  >
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        bgcolor: 'secondary.main',
                        fontSize: '0.9rem',
                        fontWeight: 700,
                      }}
                    >
                      {username ? username.charAt(0).toUpperCase() : 'S'}
                    </Avatar>
                  </IconButton>

                  <Menu
                    id="supplier-menu"
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    slotProps={{
                      paper: {
                        elevation: 2,
                        sx: { minWidth: 200, borderRadius: 2, mt: 1 },
                      },
                    }}
                  >
                    <Box sx={{ px: 2, py: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {username || 'Supplier'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {supplierCode}
                      </Typography>
                    </Box>
                    <Divider />
                    <MenuItem onClick={handleOpenChangePassword}>
                      <ListItemIcon>
                        <LockResetIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary="Change Password" />
                    </MenuItem>
                    <MenuItem onClick={() => void handleLogout()}>
                      <ListItemIcon>
                        <LogoutIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary="Logout" />
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <IconButton onClick={() => void handleLogout()} size="small" title="Sign Out">
                  <LogoutIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 }, flexGrow: 1 }}>
        <Outlet />
      </Container>

      {/* Footer line */}
      <Box component="footer" sx={{ py: 2.5, textAlign: 'center', borderTop: 1, borderColor: 'divider', mt: 'auto' }}>
        <Typography variant="caption" color="text.secondary">
          Safari Hypermarket LLC &bull; Supplier KYC &amp; UAE e-Invoicing Portal
        </Typography>
      </Box>

      {/* Voluntary Change Password Dialog */}
      <Dialog open={changePwdOpen} onClose={() => !pwdSubmitting && setChangePwdOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Change Password</DialogTitle>
        <DialogContent>
          {pwdSuccess ? (
            <Alert severity="success">Password updated successfully.</Alert>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              {pwdError && <Alert severity="error">{pwdError}</Alert>}
              <TextField
                label="Current Password"
                type="password"
                size="small"
                fullWidth
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                disabled={pwdSubmitting}
              />
              <TextField
                label="New Password"
                type="password"
                size="small"
                fullWidth
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                disabled={pwdSubmitting}
                helperText="At least 8 characters, with uppercase, lowercase, and number"
              />
              <TextField
                label="Confirm New Password"
                type="password"
                size="small"
                fullWidth
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                disabled={pwdSubmitting}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setChangePwdOpen(false)} disabled={pwdSubmitting} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={() => void handleVoluntaryPasswordChange()}
            variant="contained"
            disabled={pwdSubmitting || pwdSuccess}
          >
            {pwdSubmitting ? <CircularProgress size={20} color="inherit" /> : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Idle warning dialog */}
      <Dialog open={idleWarningOpen} onClose={() => setIdleWarningOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Session Expiring Soon</DialogTitle>
        <DialogContent>
          <DialogContentText variant="body2" color="text.secondary">
            Your login session will expire in less than 2 minutes. For your security, you will be automatically logged
            out once the session expires. Please save your work or sign in again.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setIdleWarningOpen(false)} variant="contained" size="small">
            Got it
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
