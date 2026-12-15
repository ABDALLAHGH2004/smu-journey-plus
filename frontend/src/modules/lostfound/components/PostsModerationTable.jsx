// PostsModerationTable.jsx
// Admin: every Lost & Found post with a delete button.
// Props:
//   items    - one page of items (the server sends the poster with each one)
//   onDelete - onDelete(item)

import { Link } from 'react-router-dom';
import { Table, Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import StatusBadge from '../../../components/StatusBadge';
import { fullName } from '../../../services/userService';
import { formatDate } from '../../../utils/dates';

function PostsModerationTable({ items, onDelete }) {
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
            <td>
              <Link to={`/lost-found/${item.id}`}>{item.title}</Link>
            </td>
            <td>
              <StatusBadge status={item.type} />
            </td>
            <td>
              <StatusBadge status={item.status} />
            </td>
            <td>{fullName(item.poster) || 'Unknown user'}</td>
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
