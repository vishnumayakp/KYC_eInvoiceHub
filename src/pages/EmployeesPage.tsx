import { useState } from 'react';
import {
  Box, Button, Typography, Alert, CircularProgress, Stack,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useEmployees } from '../hooks/useEmployees';
import EmployeeTable from '../components/employees/EmployeeTable';
import EmployeeFormDialog from '../components/employees/EmployeeFormDialog';
import type { Employee } from '../types/employee';

const EmployeesPage = () => {
  const { employees, loading, error, fetchEmployees, createEmployee, updateEmployee, deleteEmployee } = useEmployees();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Employee | null>(null);

  const handleOpenCreate = () => { setEditTarget(null); setDialogOpen(true); };
  const handleOpenEdit = (emp: Employee) => { setEditTarget(emp); setDialogOpen(true); };
  const handleClose = () => { setDialogOpen(false); setEditTarget(null); };

  const handleSubmit = async (data: Parameters<typeof createEmployee>[0]) => {
    if (editTarget) {
      return updateEmployee(editTarget.employeeId, data);
    }
    return createEmployee(data);
  };

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Employee Management</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {employees.length} employee{employees.length !== 1 ? 's' : ''} in the system
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button startIcon={<RefreshIcon />} onClick={fetchEmployees} variant="outlined" disabled={loading}>
            Refresh
          </Button>
          <Button startIcon={<AddIcon />} variant="contained" onClick={handleOpenCreate}>
            Add Employee
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <EmployeeTable
          employees={employees}
          onEdit={handleOpenEdit}
          onDelete={deleteEmployee}
        />
      )}

      <EmployeeFormDialog
        open={dialogOpen}
        onClose={handleClose}
        onSubmit={handleSubmit}
        employee={editTarget}
      />
    </Box>
  );
};

export default EmployeesPage;
