import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';

function ChatWindow({ messages, currentUserId, selectedUser }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <section className="chat-panel">
      <div className="chat-panel-header">
        <div>
          <p className="eyebrow">Secure thread</p>
          <h2>{selectedUser ? selectedUser.displayName : 'Select a conversation'}</h2>
        </div>
        {selectedUser ? (
          <div className="recipient-meta">
            <span>@{selectedUser.username}</span>
            <span>{selectedUser.publicKey ? 'E2EE enabled' : 'Missing public key'}</span>
          </div>
        ) : null}
      </div>

      <div className="message-stream" ref={containerRef}>
        {!selectedUser ? (
          <p className="empty-state">Pick a user from the sidebar to start chatting.</p>
        ) : messages.length === 0 ? (
          <p className="empty-state">No encrypted messages yet. Send the first one.</p>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              isOwn={Number(message.sender.id) === Number(currentUserId)}
              message={message}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default ChatWindow;

