import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  OutlinedInput,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import KeyIcon from '@mui/icons-material/Key';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import type { CreatedCredentials } from '../../types/supplier';
import { copyToClipboard } from '../../utils/clipboard';

interface CredentialsDialogProps {
  open: boolean;
  credentials: CreatedCredentials | null;
  title?: string;
  onClose: () => void;
}

export default function CredentialsDialog({
  open,
  credentials,
  title = 'Supplier Credentials Created',
  onClose,
}: CredentialsDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedAcknowledged, setCopiedAcknowledged] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  if (!credentials) return null;

  const portalUrl = `${window.location.origin}/supplier/login`;

  const handleCopyPassword = async () => {
    const ok = await copyToClipboard(credentials.temporaryPassword);
    if (ok) {
      setSnackbarMessage('Password copied to clipboard!');
      setCopiedAcknowledged(true);
    } else {
      setSnackbarMessage('Failed to copy password.');
    }
  };

  const handleCopyInvitationMessage = async () => {
    const message = `Safari Hypermarket LLC - SupplierKYC Connect

Dear ${credentials.username},

Your supplier account has been created on the Safari Hypermarket Supplier KYC & UAE e-Invoicing Portal.

Portal URL: ${portalUrl}
Supplier ID: ${credentials.supplierCode}
Temporary Password: ${credentials.temporaryPassword}

Notice: For security reasons, you will be required to change your temporary password upon your first sign in.`;

    const ok = await copyToClipboard(message);
    if (ok) {
      setSnackbarMessage('Full invitation message copied to clipboard!');
      setCopiedAcknowledged(true);
    } else {
      setSnackbarMessage('Failed to copy message.');
    }
  };

  const handleClose = () => {
    setCopiedAcknowledged(false);
    setShowPassword(false);
    onClose();
  };

  const getEmailStatusChip = () => {
    switch (credentials.emailStatus) {
      case 'Sent':
        return <Chip label="Email Sent" color="success" size="small" icon={<CheckCircleIcon />} />;
      case 'Failed':
        return <Chip label="Email Delivery Failed" color="error" size="small" />;
      default:
        return <Chip label="No Email Provided" color="default" size="small" />;
    }
  };

  return (
    <>
      <Dialog open={open} onClose={copiedAcknowledged ? handleClose : undefined} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <KeyIcon color="primary" />
          <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
            {title}
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Alert severity="warning" sx={{ fontWeight: 500 }}>
            This temporary password is shown only once and cannot be recovered later. Please securely deliver it to the supplier. If lost, use Reset Password.
          </Alert>

          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, bgcolor: 'background.default' }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Supplier ID / Sign-In Code
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 700, fontFamily: 'monospace', letterSpacing: 0.5 }}>
                  {credentials.supplierCode}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Username / Company Name
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {credentials.username}
                </Typography>
              </Box>

              {credentials.email && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                    Email & Delivery Status
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="body2">{credentials.email}</Typography>
                    {getEmailStatusChip()}
                  </Stack>
                </Box>
              )}

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Temporary Password
                </Typography>
                <OutlinedInput
                  value={credentials.temporaryPassword}
                  type={showPassword ? 'text' : 'password'}
                  readOnly
                  fullWidth
                  size="small"
                  sx={{
                    fontFamily: 'Consolas, monospace',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    letterSpacing: 2,
                    bgcolor: 'background.paper',
                  }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword((prev) => !prev)} edge="end" size="small">
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  }
                />
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Supplier Portal URL
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: 'break-all', color: 'primary.main' }}>
                  {portalUrl}
                </Typography>
              </Box>
            </Stack>
          </Paper>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              variant="outlined"
              color="primary"
              fullWidth
              startIcon={<ContentCopyIcon />}
              onClick={handleCopyPassword}
            >
              Copy Password
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              fullWidth
              startIcon={<ContentCopyIcon />}
              onClick={handleCopyInvitationMessage}
            >
              Copy Full Message
            </Button>
          </Stack>

          <FormControlLabel
            control={
              <Checkbox
                checked={copiedAcknowledged}
                onChange={(e) => setCopiedAcknowledged(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography variant="body2" color="text.secondary">
                I have securely copied or communicated these credentials to the supplier.
              </Typography>
            }
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleClose}
            disabled={!copiedAcknowledged}
          >
            Done & Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snackbarMessage}
        autoHideDuration={3000}
        onClose={() => setSnackbarMessage(null)}
        message={snackbarMessage}
      />
    </>
  );
}
