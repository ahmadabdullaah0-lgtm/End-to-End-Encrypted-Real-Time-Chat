function HeaderBar({ currentUser, socketReady, onLogout }) {
  return (
    <header className="header-bar">
      <div>
        <p className="eyebrow">Secure E2EE channel</p>
        <h1>Private chat vault</h1>
      </div>
      <div className="header-meta">
        <div className={`socket-indicator ${socketReady ? 'connected' : 'disconnected'}`}>
          <span className="socket-dot" />
          {socketReady ? 'Live WebSocket' : 'Reconnecting'}
        </div>
        <div className="current-user-chip">
          <strong>{currentUser.displayName}</strong>
          <span>@{currentUser.username}</span>
        </div>
        <button className="ghost-button" type="button" onClick={onLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}

export default HeaderBar;

