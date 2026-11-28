// AdminDashboardPage.jsx  (Module 1 – Admin dashboard, admin only)
// Statistics counted by MongoDB (GET /api/admin/stats), a bar chart of items per category,
// user management and moderation of Lost & Found posts.

import { useState, useEffect, useCallback } from 'react';
import { Row, Col } from 'react-bootstrap';
import {
  Mortarboard,
  PersonBadge,
  ShieldCheck,
  QuestionCircle,
  BoxSeam,
  CheckCircle,
} from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import PageHeader from '../../../components/PageHeader';
import StatCard from '../../../components/StatCard';
import EmptyState from '../../../components/EmptyState';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ConfirmModal from '../../../components/ConfirmModal';
import { getUsers, updateUserRole, deleteUser } from '../../../services/userService';
import { getItems, deleteItem, getAdminStats } from '../services/lostFoundService';
import CategoryBarChart from '../components/CategoryBarChart';
import UsersTable from '../components/UsersTable';
import PostsModerationTable from '../components/PostsModerationTable';
import '../lostfound.css';

function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null); // the numbers of the StatCards
  const [loading, setLoading] = useState(true);
  const [userToDelete, setUserToDelete] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Load users, items and stats at the same time (Promise.all waits for all three).
  useEffect(() => {
    Promise.all([getUsers(), getItems(), getAdminStats()]).then(([userList, itemList, numbers]) => {
      setUsers(userList);
      setItems(itemList);
      setStats(numbers);
      setLoading(false);
    });
  }, []);

  // After a change: reload the list that changed AND the numbers.
  const reloadUsers = useCallback(async () => {
    const [userList, numbers] = await Promise.all([getUsers(), getAdminStats()]);
    setUsers(userList);
    setStats(numbers);
  }, []);
  const reloadItems = useCallback(async () => {
    const [itemList, numbers] = await Promise.all([getItems(), getAdminStats()]);
    setItems(itemList);
    setStats(numbers);
  }, []);

  // ---------- Users ----------
  // The server refuses changes to your own account; the error is shown as a toast.
  const handleRoleChange = async (target, newRole) => {
    try {
      await updateUserRole(target.id, newRole);
      showToast(`${target.firstName} ${target.lastName} is now ${newRole}.`, 'success');
    } catch (error) {
      showToast(error.message, 'danger');
    }
    reloadUsers();
  };

  // The server also removes their posts and cancels their upcoming bookings.
  const handleDeleteUser = async () => {
    const target = userToDelete;
    try {
      await deleteUser(target.id);
      showToast(`${target.firstName} ${target.lastName} was deleted.`, 'success');
    } catch (error) {
      showToast(error.message, 'danger');
    }
    reloadUsers();
    reloadItems(); // their posts are gone too
  };

  // ---------- Posts ----------
  const handleDeleteItem = async () => {
    const item = itemToDelete;
    try {
      // The SERVER notifies the poster (when it's not the admin's own post).
      await deleteItem(item.id);
      showToast(`"${item.title}" deleted.`, 'success');
    } catch (error) {
      showToast(error.message, 'danger');
    }
    reloadItems();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Users and Lost & Found at a glance." />

      <Row xs={1} sm={2} lg={3} className="g-3">
        <Col>
          <StatCard label="Students" value={stats.students} icon={Mortarboard} />
        </Col>
        <Col>
          <StatCard label="Professors" value={stats.professors} icon={PersonBadge} />
        </Col>
        <Col>
          <StatCard label="Admins" value={stats.admins} icon={ShieldCheck} />
        </Col>
        <Col>
          <StatCard label="Open lost items" value={stats.openLost} icon={QuestionCircle} variant="danger" />
        </Col>
        <Col>
          <StatCard label="Found items waiting" value={stats.openFound} icon={BoxSeam} variant="warning" />
        </Col>
        <Col>
          <StatCard
            label="Returned this month"
            value={stats.returnedThisMonth}
            icon={CheckCircle}
            variant="success"
          />
        </Col>
      </Row>

      <section className="lf-section card-surface">
        <h3 className="lf-section__title">Items per category</h3>
        <CategoryBarChart items={items} />
      </section>

      <section className="lf-section card-surface">
        <h3 className="lf-section__title">Users ({users.length})</h3>
        <UsersTable
          users={users}
          currentUserId={user.id}
          onRoleChange={handleRoleChange}
          onDelete={setUserToDelete}
        />
      </section>

      <section className="lf-section card-surface">
        <h3 className="lf-section__title">Lost & Found posts ({items.length})</h3>
        {items.length === 0 ? (
          <EmptyState title="No posts yet" />
        ) : (
          <PostsModerationTable items={items} users={users} onDelete={setItemToDelete} />
        )}
      </section>

      <ConfirmModal
        show={userToDelete !== null}
        title="Delete user"
        message={
          userToDelete &&
          `Delete ${userToDelete.firstName} ${userToDelete.lastName}? Their posts are deleted and their upcoming bookings cancelled. This cannot be undone.`
        }
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDeleteUser}
        onClose={() => setUserToDelete(null)}
      />

      <ConfirmModal
        show={itemToDelete !== null}
        title="Delete post"
        message={itemToDelete && `Delete "${itemToDelete.title}"? The poster will be notified.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDeleteItem}
        onClose={() => setItemToDelete(null)}
      />
    </>
  );
}

export default AdminDashboardPage;
