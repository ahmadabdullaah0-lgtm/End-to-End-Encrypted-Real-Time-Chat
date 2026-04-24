function UserList({ users, selectedUserId, unreadCounts, onSelect }) {
  return (
    <aside className="sidebar-panel">
      <div className="sidebar-header">
        <p className="eyebrow">Available peers</p>
        <h2>Conversations</h2>
      </div>
      <div className="user-list">
        {users.length === 0 ? (
          <p className="empty-state">No other users are registered yet.</p>
        ) : (
          users.map((user) => (
            <button
              key={user.id}
              type="button"
              className={`user-card ${selectedUserId === user.id ? 'active' : ''}`}
              onClick={() => onSelect(user)}
            >
              <div>
                <div className="user-card-title">
                  <strong>{user.displayName}</strong>
                  <span className={`presence-pill ${user.online ? 'online' : 'offline'}`}>
                    {user.online ? 'Online' : 'Offline'}
                  </span>
                </div>
                <span className="user-card-subtitle">@{user.username}</span>
                <p className="user-card-meta">
                  {user.publicKey ? 'RSA key ready' : 'Awaiting key upload'}
                </p>
              </div>
              {unreadCounts[user.id] ? <span className="unread-badge">{unreadCounts[user.id]}</span> : null}
            </button>
          ))
        )}
      </div>
    </aside>
  );
}

export default UserList;

