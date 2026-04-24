import { useState } from 'react';

function MessageComposer({ disabled, onError, onSend }) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      await onSend(trimmed);
      setText('');
    } catch (error) {
      onError?.(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <textarea
        className="composer-input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={2000}
        placeholder="Write a message that will be encrypted in your browser..."
        rows={3}
      />
      <button className="primary-button" type="submit" disabled={disabled || submitting || !text.trim()}>
        {submitting ? 'Encrypting...' : 'Encrypt and send'}
      </button>
    </form>
  );
}

export default MessageComposer;
