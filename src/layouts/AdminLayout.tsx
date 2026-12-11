import React, { useEffect, useState } from 'react';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import RateReviewIcon from '@mui/icons-material/RateReview';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';
import BrandLogo from '../components/common/BrandLogo';
import PageFooter from '../components/common/PageFooter';
import SkipToContent from '../components/common/SkipToContent';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../auth/permissions';
import { adminVerificationService } from '../services/adminVerificationService';

const DRAWER_WIDTH = 250;

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  showPendingBadge?: boolean;
  requiresPermission?: 'canReview' | 'canManageUsers';
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: <DashboardIcon /> },
  { label: 'Review Queue', path: '/admin/reviews', icon: <RateReviewIcon />, showPendingBadge: true, requiresPermission: 'canReview' },
  { label: 'Suppliers', path: '/admin/suppliers', icon: <PeopleAltIcon /> },
  { label: 'Users', path: '/admin/users', icon: <ManageAccountsIcon />, requiresPermission: 'canManageUsers' },
];

export default function AdminLayout() {
  const { logout, username, role, isUser } = useAuth();
  const permissions = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const visibleNavItems = navItems.filter((item) => {
    if (!item.requiresPermission) return true;
    return permissions[item.requiresPermission];
  });

  useEffect(() => {
    if (!permissions.canReview) return;
    let active = true;
    void adminVerificationService
      .getDashboardStats()
      .then((s) => {
        if (active) setPendingCount(s.pendingSubmissions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname, permissions.canReview]);

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleMenuClose();
    logout();
    navigate('/admin/login');
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ p: 2.25 }}>
        <BrandLogo portal="admin" />
      </Box>

      <Divider />

      <List sx={{ px: 1.5, py: 2 }}>
        {visibleNavItems.map((item) => {
          const isSelected =
            item.path === '/admin/reviews'
              ? location.pathname.startsWith('/admin/reviews')
              : location.pathname === item.path;
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                component={RouterLink}
                to={item.path}
                selected={isSelected}
                onClick={() => isMobile && setMobileOpen(false)}
                sx={{
                  borderRadius: 2,
                  py: 1,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      bgcolor: 'primary.dark',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'primary.contrastText',
                    },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 40,
                    color: isSelected ? 'inherit' : 'text.secondary',
                  }}
                >
                  {item.showPendingBadge ? (
                    <Badge badgeContent={pendingCount} color="warning" max={99} invisible={pendingCount === 0}>
                      {item.icon}
                    </Badge>
                  ) : (
                    item.icon
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography sx={{ fontWeight: isSelected ? 700 : 500, fontSize: '0.9rem' }}>
                      {item.label}
                    </Typography>
                  }
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <SkipToContent targetId="main-content" />
      {/* App Bar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          color: 'text.primary',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {isMobile && (
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ mr: 1 }}
              >
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ fontWeight: 700, display: { xs: 'none', sm: 'block' } }}>
              Admin Portal
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ThemeToggle size="small" />

            <IconButton
              onClick={handleMenuOpen}
              size="small"
              aria-label="Account settings"
              aria-controls={Boolean(anchorEl) ? 'admin-menu' : undefined}
              aria-haspopup="true"
              aria-expanded={Boolean(anchorEl) ? 'true' : undefined}
            >
              <Avatar sx={{ width: 34, height: 34, bgcolor: isUser ? 'secondary.main' : 'primary.main', fontSize: '0.9rem', fontWeight: 700 }}>
                {(username?.[0] ?? (isUser ? 'U' : 'A')).toUpperCase()}
              </Avatar>
            </IconButton>

            <Menu
              id="admin-menu"
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              slotProps={{
                paper: {
                  elevation: 2,
                  sx: { minWidth: 210, borderRadius: 2, mt: 1 },
                },
              }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                  {username || (isUser ? 'User' : 'Admin')}
                </Typography>
                <Box sx={{ mt: 0.75 }}>
                  <Chip
                    size="small"
                    icon={isUser ? <VisibilityIcon /> : <AdminPanelSettingsIcon />}
                    label={role === 'User' ? 'User' : 'Admin'}
                    color={isUser ? 'default' : 'primary'}
                    variant={isUser ? 'outlined' : 'filled'}
                    data-testid="user-menu-role-chip"
                    sx={{ fontWeight: 600 }}
                  />
                </Box>
              </Box>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Logout" />
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Responsive Left Navigation Drawer */}
      <Box
        component="nav"
        sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
        aria-label="navigation"
      >
        {/* Mobile Temporary Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: DRAWER_WIDTH,
              bgcolor: 'background.paper',
              borderRight: 1,
              borderColor: 'divider',
            },
          }}
        >
          {drawerContent}
        </Drawer>

        {/* Desktop Permanent Drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: DRAWER_WIDTH,
              bgcolor: 'background.paper',
              borderRight: 1,
              borderColor: 'divider',
            },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main Content Area */}
      <Box
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: 8,
        }}
      >
        <Box
          component="main"
          id="main-content"
          sx={{
            flexGrow: 1,
            p: { xs: 2, sm: 3, md: 4 },
          }}
        >
          <Outlet />
        </Box>
        <PageFooter />
      </Box>
    </Box>
  );
}
