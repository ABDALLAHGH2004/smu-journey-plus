// AdminDashboardPage.jsx  (Module 1 – Admin dashboard, admin only)
// Real statistics from the services, a bar chart of items per category,
// user management and moderation of Lost & Found posts.

import { useState, useEffect, useMemo, useCallback } from 'react';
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
import { getUsers, updateUser, deleteUser } from '../../../services/userService';
import { getItems, deleteItem } from '../services/lostFoundService';
import CategoryBarChart from '../components/CategoryBarChart';
import UsersTable from '../components/UsersTable';
import PostsModerationTable from '../components/PostsModerationTable';
import '../lostfound.css';

// true if the ISO date is in the current month of the current year
function isThisMonth(isoDate) {
  const date = new Date(isoDate);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userToDelete, setUserToDelete] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Load users and items at the same time (Promise.all waits for both).
  useEffect(() => {
    Promise.all([getUsers(), getItems()]).then(([userList, itemList]) => {
      setUsers(userList);
      setItems(itemList);
      setLoading(false);
    });
  }, []);

  const reloadUsers = useCallback(async () => setUsers(await getUsers()), []);
  const reloadItems = useCallback(async () => setItems(await getItems()), []);

  // All the numbers of the StatCards, recomputed only when users or items change.
  const stats = useMemo(
    () => ({
      students: users.filter((u) => u.role === 'student').length,
      professors: users.filter((u) => u.role === 'professor').length,
      admins: users.filter((u) => u.role === 'admin').length,
      openLost: items.filter((i) => i.type === 'lost' && i.status === 'open').length,
      openFound: items.filter((i) => i.type === 'found' && i.status === 'open').length,
      returnedThisMonth: items.filter((i) => i.status === 'returned' && isThisMonth(i.returnedAt)).length,
    }),
    [users, items]
  );

  // ---------- Users ----------
  const handleRoleChange = async (target, newRole) => {
    await updateUser(target.id, { role: newRole });
    showToast(`${target.firstName} ${target.lastName} is now ${newRole}.`, 'success');
    reloadUsers();
  };

  const handleDeleteUser = async () => {
    const target = userToDelete;
    await deleteUser(target.id);
    showToast(`${target.firstName} ${target.lastName} was deleted.`, 'success');
    reloadUsers();
  };

  // ---------- Posts ----------
  const handleDeleteItem = async () => {
    const item = itemToDelete;
    await deleteItem(item.id);
    // Tell the poster (saved notification, they see it in their bell).
    // No need to notify the admin about their own post.
    if (item.postedBy !== user.id) {
      notify(item.postedBy, 'Post removed', `Your post "${item.title}" was removed by an administrator.`);
    }
    showToast(`"${item.title}" deleted.`, 'success');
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
        message={userToDelete && `Delete ${userToDelete.firstName} ${userToDelete.lastName}? This cannot be undone.`}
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
