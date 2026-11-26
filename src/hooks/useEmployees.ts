import { useState, useEffect, useCallback } from 'react';
import { employeeService } from '../services/employeeService';
import type { Employee, CreateEmployeeDto, UpdateEmployeeDto } from '../types/employee';

export const useEmployees = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await employeeService.getAll();
      setEmployees(data);
    } catch (err: unknown) {
      setError('Failed to load employees. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const createEmployee = async (data: CreateEmployeeDto): Promise<boolean> => {
    try {
      await employeeService.create(data);
      await fetchEmployees();
      return true;
    } catch (err: unknown) {
      setError('Failed to create employee.');
      return false;
    }
  };

  const updateEmployee = async (id: number, data: UpdateEmployeeDto): Promise<boolean> => {
    try {
      await employeeService.update(id, data);
      await fetchEmployees();
      return true;
    } catch (err: unknown) {
      setError('Failed to update employee.');
      return false;
    }
  };

  const deleteEmployee = async (id: number): Promise<boolean> => {
    try {
      await employeeService.delete(id);
      await fetchEmployees();
      return true;
    } catch (err: unknown) {
      setError('Failed to delete employee.');
      return false;
    }
  };

  return { employees, loading, error, fetchEmployees, createEmployee, updateEmployee, deleteEmployee };
};
