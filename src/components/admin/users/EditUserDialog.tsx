import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminUserService } from '../../../services/adminUserService';
import {
  AdminUserApiError,
  type AdminUserItem,
} from '../../../types/adminUser';

const editAdminUserSchema = z.object({
  fullName: z.string().trim().max(200, 'Full name must not exceed 200 characters.').optional(),
  role: z.enum(['Admin', 'User']),
});

type EditAdminFormValues = z.infer<typeof editAdminUserSchema>;

interface EditUserDialogProps {
  open: boolean;
  user: AdminUserItem | null;
  isSelf: boolean;
  onClose: () => void;
  onSuccess: (updated: AdminUserItem) => void;
}

export default function EditUserDialog({
  open,
  user,
  isSelf,
  onClose,
  onSuccess,
}: EditUserDialogProps) {
  const submittingRef = useRef(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<EditAdminFormValues>({
    resolver: zodResolver(editAdminUserSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: '',
      role: 'User',
    },
  });

  useEffect(() => {
    if (open && user) {
      reset({
        fullName: user.fullName || '',
        role: user.role === 'Admin' ? 'Admin' : 'User',
      });
      setServerError(null);
      submittingRef.current = false;
    } else if (!open) {
      setServerError(null);
      submittingRef.current = false;
    }
  }, [open, user, reset]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const onSubmit = async (values: EditAdminFormValues) => {
    if (!user || submittingRef.current) return;
    submittingRef.current = true;
    setServerError(null);

    try {
      const updated = await adminUserService.update(user.id, {
        fullName: values.fullName?.trim() ?? '',
        isActive: user.isActive,
        role: isSelf ? user.role : values.role,
      });
      onSuccess(updated);
    } catch (err: unknown) {
      if (err instanceof AdminUserApiError) {
        setServerError(err.message);
      } else {
        setServerError('Failed to update admin user. Please try again.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="edit-admin-user-title"
      data-testid="edit-user-dialog"
    >
      <DialogTitle id="edit-admin-user-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <EditIcon color="primary" aria-hidden />
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          Edit User — {user?.userName}
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent dividers>
          <Stack spacing={2}>
            {serverError && (
              <Alert severity="error" role="alert" data-testid="edit-user-error-alert">
                {serverError}
              </Alert>
            )}

            <TextField
              label="User Name"
              value={user?.userName ?? ''}
              fullWidth
              size="small"
              disabled
              helperText="User name cannot be changed after creation."
            />

            <TextField
              label="Full Name (optional)"
              fullWidth
              size="small"
              autoComplete="off"
              disabled={isSubmitting}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName?.message}
              {...register('fullName')}
              slotProps={{ htmlInput: { 'data-testid': 'edit-user-fullname-input' } }}
            />

            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Tooltip title={isSelf ? 'You cannot change your own role.' : ''}>
                  <span>
                    <TextField
                      {...field}
                      select
                      label="Role"
                      fullWidth
                      size="small"
                      required
                      disabled={isSubmitting || isSelf}
                      error={Boolean(errors.role)}
                      helperText={
                        isSelf
                          ? 'You cannot change your own role.'
                          : field.value === 'Admin'
                            ? 'Admin: Full access to manage suppliers, review KYC forms, and manage admin users.'
                            : 'User: Can add/import suppliers and manage the Review Queue.'
                      }
                      slotProps={{
                        htmlInput: { 'data-testid': 'edit-user-role-input' },
                        select: { 'aria-label': 'Role' },
                      }}
                      data-testid="edit-user-role-select"
                    >
                      <MenuItem value="User">User (Review & View)</MenuItem>
                      <MenuItem value="Admin">Admin (Full access)</MenuItem>
                    </TextField>
                  </span>
                </Tooltip>
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button onClick={handleClose} disabled={isSubmitting} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!isValid || isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined}
            data-testid="edit-user-submit-btn"
          >
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
