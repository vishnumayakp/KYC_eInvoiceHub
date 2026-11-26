import React, { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, IconButton, Chip, Tooltip, Typography, Box,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import type { Employee } from '../../types/employee';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

interface EmployeeTableProps {
  employees: Employee[];
  onEdit: (employee: Employee) => void;
  onDelete: (id: number) => Promise<boolean>;
}

const deptColor: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'error' | 'default'> = {
  Engineering: 'primary',
  HR: 'secondary',
  Finance: 'success',
  Marketing: 'warning',
  IT: 'info',
  Sales: 'error',
};

const EmployeeTable: React.FC<EmployeeTableProps> = ({ employees, onEdit, onDelete }) => {
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const handleDeleteConfirm = async () => {
    if (deleteTarget) {
      await onDelete(deleteTarget.employeeId);
      setDeleteTarget(null);
    }
  };

  if (employees.length === 0) {
    return (
      <Box sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">No employees found. Add one to get started.</Typography>
      </Box>
    );
  }

  return (
    <>
      <TableContainer component={Paper} elevation={2}>
        <Table sx={{ minWidth: 750 }}>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              {['ID', 'Name', 'Email', 'Phone', 'Department', 'Salary', 'Created', 'Actions'].map((h) => (
                <TableCell key={h} sx={{ color: 'white', fontWeight: 700 }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {employees.map((emp) => (
              <TableRow key={emp.employeeId} hover>
                <TableCell>{emp.employeeId}</TableCell>
                <TableCell><strong>{emp.firstName} {emp.lastName}</strong></TableCell>
                <TableCell>{emp.email}</TableCell>
                <TableCell>{emp.phone || '—'}</TableCell>
                <TableCell>
                  <Chip label={emp.department} color={deptColor[emp.department] ?? 'default'} size="small" />
                </TableCell>
                <TableCell>₹{emp.salary.toLocaleString('en-IN')}</TableCell>
                <TableCell>{new Date(emp.createdDate).toLocaleDateString('en-IN')}</TableCell>
                <TableCell>
                  <Tooltip title="Edit">
                    <IconButton size="small" color="primary" onClick={() => onEdit(emp)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => setDeleteTarget(emp)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        name={deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}` : ''}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};

export default EmployeeTable;
