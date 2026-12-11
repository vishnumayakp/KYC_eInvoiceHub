import React, { useId, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import type { ExportSnackbarState } from '../../hooks/useExport';

export interface ExportButtonProps {
  label?: string;
  onExcel: () => void | Promise<void>;
  onPdf?: () => void | Promise<void>;
  disabled?: boolean;
  disabledReason?: string;
  tooltip?: string;
  excelHelperText?: string;
  loading?: boolean;
  size?: 'small' | 'medium' | 'large';
  variant?: 'outlined' | 'contained' | 'text';
  compactOnMobile?: boolean;
  dataTestId?: string;
  snackbar?: ExportSnackbarState;
  liveMessage?: string;
  onCloseSnackbar?: () => void;
  onRetry?: () => void;
}

/**
 * Reusable accessible download control supporting Excel (.xlsx) and optional PDF
 * via a keyboard-navigable MUI Menu (or a single button when only Excel applies).
 */
export const ExportButton: React.FC<ExportButtonProps> = ({
  label = 'Download',
  onExcel,
  onPdf,
  disabled = false,
  disabledReason,
  tooltip,
  excelHelperText,
  loading = false,
  size = 'small',
  variant = 'outlined',
  compactOnMobile = false,
  dataTestId = 'export-button',
  snackbar,
  liveMessage,
  onCloseSnackbar,
  onRetry,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const menuId = useId();
  const descId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const hasMultipleFormats = Boolean(onPdf);
  const isMenuOpen = Boolean(anchorEl);
  const isDisabled = disabled || loading;
  const activeTooltip = disabled && disabledReason ? disabledReason : tooltip || '';

  const handleCloseMenu = (returnFocus = false) => {
    setAnchorEl(null);
    if (returnFocus) {
      window.setTimeout(() => {
        triggerRef.current?.focus();
      }, 0);
    }
  };

  const handleTriggerClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    if (!hasMultipleFormats) {
      void onExcel();
      return;
    }
    setAnchorEl(event.currentTarget);
  };

  const handleSelectExcel = () => {
    handleCloseMenu(true);
    void onExcel();
  };

  const handleSelectPdf = () => {
    handleCloseMenu(true);
    if (onPdf) void onPdf();
  };

  const iconEl = loading ? (
    <CircularProgress size={16} color="inherit" aria-hidden="true" />
  ) : (
    <DownloadOutlinedIcon fontSize="small" />
  );

  const buttonNode =
    compactOnMobile && isMobile ? (
      <IconButton
        ref={triggerRef}
        size={size === 'large' ? 'medium' : size}
        color="primary"
        onClick={handleTriggerClick}
        disabled={isDisabled}
        aria-label={label}
        aria-haspopup={hasMultipleFormats ? 'menu' : undefined}
        aria-expanded={hasMultipleFormats ? (isMenuOpen ? 'true' : 'false') : undefined}
        aria-controls={hasMultipleFormats && isMenuOpen ? menuId : undefined}
        aria-describedby={disabled && disabledReason ? descId : undefined}
        data-testid={dataTestId}
        sx={{ minWidth: 40, minHeight: 40 }}
      >
        {iconEl}
      </IconButton>
    ) : (
      <Button
        ref={triggerRef}
        size={size}
        variant={variant}
        startIcon={iconEl}
        endIcon={hasMultipleFormats ? <ArrowDropDownIcon /> : undefined}
        onClick={handleTriggerClick}
        disabled={isDisabled}
        aria-haspopup={hasMultipleFormats ? 'menu' : undefined}
        aria-expanded={hasMultipleFormats ? (isMenuOpen ? 'true' : 'false') : undefined}
        aria-controls={hasMultipleFormats && isMenuOpen ? menuId : undefined}
        aria-describedby={disabled && disabledReason ? descId : undefined}
        data-testid={dataTestId}
        sx={{ minWidth: hasMultipleFormats ? 124 : 116 }}
      >
        {loading ? 'Downloading...' : label}
      </Button>
    );

  return (
    <>
      {activeTooltip ? (
        <Tooltip title={activeTooltip}>
          <span style={{ display: 'inline-flex' }}>{buttonNode}</span>
        </Tooltip>
      ) : (
        buttonNode
      )}

      {disabled && disabledReason && (
        <Box
          component="span"
          id={descId}
          sx={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
            whiteSpace: 'nowrap',
          }}
        >
          {disabledReason}
        </Box>
      )}

      {hasMultipleFormats && (
        <Menu
          id={menuId}
          anchorEl={anchorEl}
          open={isMenuOpen}
          onClose={() => handleCloseMenu(true)}
          slotProps={{ list: { 'aria-label': `${label} format options` } }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem onClick={handleSelectExcel} data-testid={`${dataTestId}-excel`}>
            <ListItemIcon>
              <TableChartOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Excel (.xlsx)" secondary={excelHelperText} />
          </MenuItem>
          <MenuItem onClick={handleSelectPdf} data-testid={`${dataTestId}-pdf`}>
            <ListItemIcon>
              <PictureAsPdfOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="PDF" />
          </MenuItem>
        </Menu>
      )}

      {/* Screen-reader live region for async download results */}
      {liveMessage !== undefined && (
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
      )}

      {snackbar && onCloseSnackbar && (
        <Snackbar
          open={snackbar.open}
          autoHideDuration={snackbar.severity === 'success' ? 4000 : 6000}
          onClose={onCloseSnackbar}
        >
          <Alert
            severity={snackbar.severity}
            onClose={onCloseSnackbar}
            variant="filled"
            action={
              snackbar.severity === 'error' && snackbar.retryable && onRetry ? (
                <Button color="inherit" size="small" onClick={onRetry}>
                  Retry
                </Button>
              ) : undefined
            }
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      )}
    </>
  );
};

export default ExportButton;
