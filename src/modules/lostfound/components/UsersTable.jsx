// UsersTable.jsx
// Admin: list of users with a role dropdown and a delete button.
// The admin's own row is locked: they cannot change their own role or delete themself
// (otherwise they could lock everyone out of the admin pages).
// Props:
//   users         - all users
//   currentUserId - id of the logged-in admin
//   onRoleChange  - onRoleChange(user, newRole)
//   onDelete      - onDelete(user)

import { Table, Form, Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';

const ROLES = ['student', 'professor', 'admin'];

function UsersTable({ users, currentUserId, onRoleChange, onDelete }) {
  return (
    // responsive: on phones the table scrolls inside its box, not the whole page
    <Table responsive hover className="lf-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th className="text-end">Actions</th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => {
          const isMe = u.id === currentUserId;
          return (
            <tr key={u.id}>
              <td>
                {u.firstName} {u.lastName}
                {isMe && <span className="text-muted-custom small"> (you)</span>}
              </td>
              <td>{u.email}</td>
              <td>
                <Form.Select
                  size="sm"
                  value={u.role}
                  disabled={isMe}
                  onChange={(e) => onRoleChange(u, e.target.value)}
                  aria-label={`Role of ${u.firstName}`}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </Form.Select>
              </td>
              <td className="text-end">
                <Button
                  variant="outline-danger"
                  size="sm"
                  disabled={isMe}
                  onClick={() => onDelete(u)}
                  aria-label={`Delete ${u.firstName}`}
                >
                  <Trash />
                </Button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

export default UsersTable;
