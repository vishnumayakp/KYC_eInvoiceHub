import { useFormik } from 'formik';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem,
} from '@mui/material';
import type { Employee, CreateEmployeeDto, UpdateEmployeeDto } from '../../types/employee';

interface EmployeeFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateEmployeeDto | UpdateEmployeeDto) => Promise<boolean>;
  employee?: Employee | null;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  department?: string;
  salary?: string;
}

const DEPARTMENTS = ['Engineering', 'HR', 'Finance', 'Marketing', 'Operations', 'Sales', 'IT', 'Legal'];

const EmployeeFormDialog = ({ open, onClose, onSubmit, employee }: EmployeeFormDialogProps) => {
  const isEdit = !!employee;

  const formik = useFormik<CreateEmployeeDto>({
    enableReinitialize: true,
    initialValues: {
      firstName: employee?.firstName ?? '',
      lastName: employee?.lastName ?? '',
      email: employee?.email ?? '',
      phone: employee?.phone ?? '',
      department: employee?.department ?? '',
      salary: employee?.salary ?? 0,
    },
    validate: (values) => {
      const errors: FormErrors = {};
      if (!values.firstName.trim()) errors.firstName = 'Required';
      if (!values.lastName.trim()) errors.lastName = 'Required';
      if (!values.email.trim()) errors.email = 'Required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Invalid email';
      if (!values.department) errors.department = 'Required';
      if (values.salary < 0) errors.salary = 'Must be positive';
      return errors as Record<string, string>;
    },
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      const success = await onSubmit(values);
      setSubmitting(false);
      if (success) {
        resetForm();
        onClose();
      }
    },
  });

  const handleClose = () => {
    formik.resetForm();
    onClose();
  };

  const formErrors = formik.errors as unknown as FormErrors;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
      <form onSubmit={formik.handleSubmit}>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="First Name" name="firstName"
                value={formik.values.firstName} onChange={formik.handleChange}
                error={formik.touched.firstName && Boolean(formErrors.firstName)}
                helperText={formik.touched.firstName && formErrors.firstName}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="Last Name" name="lastName"
                value={formik.values.lastName} onChange={formik.handleChange}
                error={formik.touched.lastName && Boolean(formErrors.lastName)}
                helperText={formik.touched.lastName && formErrors.lastName}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth label="Email" name="email" type="email"
                value={formik.values.email} onChange={formik.handleChange}
                error={formik.touched.email && Boolean(formErrors.email)}
                helperText={formik.touched.email && formErrors.email}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="Phone" name="phone"
                value={formik.values.phone} onChange={formik.handleChange}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth select label="Department" name="department"
                value={formik.values.department} onChange={formik.handleChange}
                error={formik.touched.department && Boolean(formErrors.department)}
                helperText={formik.touched.department && formErrors.department}
              >
                {DEPARTMENTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth label="Salary (₹)" name="salary" type="number"
                value={formik.values.salary} onChange={formik.handleChange}
                error={formik.touched.salary && Boolean(formErrors.salary)}
                helperText={formik.touched.salary && formErrors.salary}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} color="inherit">Cancel</Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {isEdit ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default EmployeeFormDialog;
