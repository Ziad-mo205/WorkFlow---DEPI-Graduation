import { useEffect, useState } from 'react';
import { FiPlus, FiSearch, FiX } from 'react-icons/fi';
import Swal from 'sweetalert2';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import EmployeesTable from '../components/EmployeesManagement/EmployeesTable';
import EmployeeFormModal from '../components/EmployeesManagement/EmployeeFormModal';
import ChangeRoleModal from '../components/EmployeesManagement/ChangeRoleModal';

const getEmployeeId = (emp) => emp?._id || emp?.id;

const EmployeesManagement = () => {
  const { user: authUser } = useAuth();
  const currentUser = authUser || {
    name: 'User',
    role: 'Employee',
  };
  const isAdmin = currentUser.role?.toLowerCase() === 'admin';

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formModalState, setFormModalState] = useState({
    isOpen: false,
    mode: 'add',
    employee: null,
  });
  const [roleModalEmployee, setRoleModalEmployee] = useState(null);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/users');
      const list = Array.isArray(res?.data)
        ? res.data
        : res?.data?.users || res?.data?.employees || [];
      setEmployees(list);
    } catch (error) {
      Swal.fire({
        title: 'Failed to load employees',
        text: error.message || 'Could not fetch employees from server.',
        icon: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter((emp) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q) ||
      (emp.jobTitle || '').toLowerCase().includes(q);

    const matchesDept =
      departmentFilter === 'All' || emp.department === departmentFilter;
    const matchesRole = roleFilter === 'All' || emp.role === roleFilter;
    const matchesStatus =
      statusFilter === 'All' || emp.status === statusFilter;

    return matchesSearch && matchesDept && matchesRole && matchesStatus;
  });

  const handleSaveEmployee = async (formPayload) => {
    try {
      const isEdit = formModalState.mode === 'edit' && formModalState.employee;
      const empId = getEmployeeId(formModalState.employee);

      const endpoint = isEdit ? `/users/${empId}` : '/users';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await apiRequest(endpoint, {
        method,
        body: formPayload,
      });

      const savedEmp = res?.data?.user || res?.data;

      if (savedEmp && getEmployeeId(savedEmp)) {
        const savedId = getEmployeeId(savedEmp);
        setEmployees((prev) => {
          const exists = prev.some((e) => getEmployeeId(e) === savedId);
          if (exists) {
            return prev.map((e) => (getEmployeeId(e) === savedId ? savedEmp : e));
          }
          return [savedEmp, ...prev];
        });
      } else {
        await fetchEmployees();
      }

      setFormModalState({ isOpen: false, mode: 'add', employee: null });

      Swal.fire({
        title: isEdit ? 'Employee updated' : 'Employee added',
        icon: 'success',
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: 'Save failed',
        text: error.message || 'Could not save employee.',
        icon: 'error',
      });
    }
  };

  const handleSaveRole = async (employeeId, newRole) => {
    try {
      const res = await apiRequest(`/users/${employeeId}/role`, {
        method: 'PATCH',
        body: { role: newRole },
      });

      const updated = res?.data?.user || res?.data;
      setEmployees((prev) =>
        prev.map((emp) => {
          if (getEmployeeId(emp) !== employeeId) return emp;
          return updated ? { ...emp, ...updated } : { ...emp, role: newRole };
        })
      );

      setRoleModalEmployee(null);

      Swal.fire({
        title: 'Role updated',
        text: `Role changed to ${newRole}.`,
        icon: 'success',
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: 'Role update failed',
        text: error.message || 'Could not update role.',
        icon: 'error',
      });
    }
  };

  const handleDeactivateEmployee = (emp) => {
    const empId = getEmployeeId(emp);
    Swal.fire({
      title: 'Deactivate employee?',
      text: `${emp.name} will be marked as Inactive.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, deactivate',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiRequest(`/users/${empId}`, {
            method: 'PATCH',
            body: { status: 'Inactive' },
          });

          setEmployees((prev) =>
            prev.map((item) =>
              getEmployeeId(item) === empId
                ? { ...item, status: 'Inactive' }
                : item
            )
          );

          Swal.fire({
            title: 'Deactivated',
            icon: 'success',
            timer: 1200,
            showConfirmButton: false,
          });
        } catch (error) {
          Swal.fire({
            title: 'Deactivation failed',
            text: error.message || 'Could not deactivate employee.',
            icon: 'error',
          });
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDepartmentFilter('All');
    setRoleFilter('All');
    setStatusFilter('All');
  };

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Employees
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isAdmin
                ? 'Manage team members, roles, and account status'
                : 'View company employee directory'}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() =>
                setFormModalState({ isOpen: true, mode: 'add', employee: null })
              }
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <FiPlus className="h-4 w-4" />
              Add Employee
            </button>
          )}
        </div>

        {/* Search & Filters Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
          {/* Search Input */}
          <div className="relative flex-1">
            <FiSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-9 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <FiX className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Delivery">Delivery</option>
              <option value="Design">Design</option>
              <option value="Quality">Quality</option>
              <option value="IT">IT</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Manager">Manager</option>
              <option value="Employee">Employee</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Table / Loading / Empty State */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Loading employees...
          </div>
        ) : filteredEmployees.length > 0 ? (
          <EmployeesTable
            employees={filteredEmployees}
            isAdmin={isAdmin}
            onEdit={(emp) =>
              setFormModalState({ isOpen: true, mode: 'edit', employee: emp })
            }
            onOpenChangeRole={(emp) => setRoleModalEmployee(emp)}
            onDeactivate={handleDeactivateEmployee}
          />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {searchQuery
                ? `No results for "${searchQuery}"`
                : 'No employees match the selected filters'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
              We couldn&apos;t find any employees matching your search and
              filters. Try a different keyword or clear the filters.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Clear search
                </button>
              )}
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Reset filters
              </button>
            </div>
          </div>
        )}

        {/* Add / Edit Modal */}
        <EmployeeFormModal
          key={`${formModalState.mode}-${getEmployeeId(formModalState.employee) || 'new'}-${formModalState.isOpen}`}
          isOpen={formModalState.isOpen}
          mode={formModalState.mode}
          initialEmployee={formModalState.employee}
          onClose={() =>
            setFormModalState({ isOpen: false, mode: 'add', employee: null })
          }
          onSave={handleSaveEmployee}
          onDeactivate={handleDeactivateEmployee}
        />

        {/* Change Role Modal */}
        <ChangeRoleModal
          key={
            roleModalEmployee
              ? `role-${getEmployeeId(roleModalEmployee)}`
              : 'role-closed'
          }
          employee={roleModalEmployee}
          onClose={() => setRoleModalEmployee(null)}
          onSaveRole={handleSaveRole}
        />
      </div>
    </div>
  );
};

export default EmployeesManagement;