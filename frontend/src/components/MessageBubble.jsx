function MessageBubble({ message, isOwn }) {
  const timestamp = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <article className={`message-bubble ${isOwn ? 'own' : 'incoming'}`}>
      <div className="message-meta">
        <strong>{isOwn ? 'You' : message.sender.displayName}</strong>
        <span>{timestamp}</span>
        {isOwn ? <span className="message-status">{message.status.toLowerCase()}</span> : null}
      </div>
      <p>{message.plainText}</p>
    </article>
  );
}

export default MessageBubble;

