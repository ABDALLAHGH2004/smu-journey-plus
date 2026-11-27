// PostsModerationTable.jsx
// Admin: every Lost & Found post with a delete button.
// Props:
//   items    - all items
//   users    - all users (to show the poster's name)
//   onDelete - onDelete(item)

import { Table, Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import StatusBadge from '../../../components/StatusBadge';
import { formatDate } from '../constants';

function PostsModerationTable({ items, users, onDelete }) {
  // user id -> "First Last"
  const posterName = (userId) => {
    const poster = users.find((u) => u.id === userId);
    return poster ? `${poster.firstName} ${poster.lastName}` : 'Unknown user';
  };

  return (
    <Table responsive hover className="lf-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Type</th>
          <th>Status</th>
          <th>Posted by</th>
          <th>Date</th>
          <th className="text-end">Actions</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>{item.title}</td>
            <td>
              <StatusBadge status={item.type} />
            </td>
            <td>
              <StatusBadge status={item.status} />
            </td>
            <td>{posterName(item.postedBy)}</td>
            <td className="text-nowrap">{formatDate(item.createdAt)}</td>
            <td className="text-end">
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => onDelete(item)}
                aria-label={`Delete ${item.title}`}
              >
                <Trash />
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export default PostsModerationTable;
