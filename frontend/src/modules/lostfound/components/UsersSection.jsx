// UsersSection.jsx
// Admin: the user management: search, one page of users, change a role, delete an account.
// Both actions ask "Are you sure?" first. The server refuses changes to your own account.
// Props:
//   onChange - called after a change (the numbers at the top of the page must follow)

import { useState, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import EmptyState from '../../../components/EmptyState';
import ConfirmModal from '../../../components/ConfirmModal';
import PageNav from '../../../components/PageNav';
import SearchField from '../../../components/SearchField';
import { getUsers, updateUserRole, deleteUser, fullName } from '../../../services/userService';
import UsersTable from './UsersTable';

function UsersSection({ onChange }) {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [filters, setFilters] = useState({ search: '', page: 1 });
  const load = useCallback(() => getUsers(filters), [filters]);
  const { data: result, error, reload } = useLoad(load);

  const [roleChange, setRoleChange] = useState(null); // { target, role } waiting for "Are you sure?"
  const [toDelete, setToDelete] = useState(null);

  const handleSearch = useCallback((search) => setFilters({ search, page: 1 }), []);

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleRoleChange = async () => {
    const { target, role } = roleChange;
    await updateUserRole(target.id, role);
    showToast(`${fullName(target)} is now ${role}.`, 'success');
    reload();
    onChange();
  };

  // The server also removes their posts and cancels their upcoming bookings.
  const handleDelete = async () => {
    await deleteUser(toDelete.id);
    showToast(`${fullName(toDelete)} was deleted.`, 'success');
    reload();
    onChange();
  };

  return (
    <section className="lf-section card-surface">
      <h2 className="lf-section__title">Users{result && ` (${result.total})`}</h2>
      <SearchField
        id="users-search"
        label="Search"
        className="mb-3"
        placeholder="Name or email…"
        value={filters.search}
        onSearch={handleSearch}
      />

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}
      {!error && result && result.total === 0 && <EmptyState title="No user found" message="Try another name." />}
      {!error && result && result.total > 0 && (
        <>
          <UsersTable
            users={result.items}
            currentUserId={user.id}
            onRoleChange={(target, role) => setRoleChange({ target, role })}
            onDelete={setToDelete}
          />
          <PageNav result={result} onChange={(page) => setFilters({ ...filters, page })} label="users" />
        </>
      )}

      <ConfirmModal
        show={roleChange !== null}
        title="Change role"
        message={
          roleChange &&
          `Make ${fullName(roleChange.target)} ${roleChange.role === 'admin' ? 'an admin' : `a ${roleChange.role}`}? They will see other pages and lose the ones of their current role.`
        }
        confirmText="Change role"
        onConfirm={handleRoleChange}
        onClose={() => setRoleChange(null)}
      />
      <ConfirmModal
        show={toDelete !== null}
        title="Delete user"
        message={
          toDelete &&
          `Delete ${fullName(toDelete)}? Their posts are deleted and their upcoming bookings cancelled. This cannot be undone.`
        }
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </section>
  );
}

export default UsersSection;
