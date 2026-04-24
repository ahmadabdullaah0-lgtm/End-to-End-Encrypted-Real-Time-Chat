import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatWindow from '../components/ChatWindow';
import HeaderBar from '../components/HeaderBar';
import MessageComposer from '../components/MessageComposer';
import NoticeBanner from '../components/NoticeBanner';
import UserList from '../components/UserList';
import { useAuth } from '../context/AuthContext';
import { decryptTextMessage, encryptTextMessage } from '../crypto/cryptoService';
import { fetchConversation } from '../services/messageService';
import { fetchUsers } from '../services/userService';
import ChatSocketClient from '../websocket/chatSocket';

function mergeMessages(currentMessages = [], incomingMessages) {
  const nextMessages = Array.isArray(incomingMessages) ? incomingMessages : [incomingMessages];
  const messageMap = new Map(currentMessages.map((message) => [message.id, message]));

  nextMessages.forEach((message) => {
    messageMap.set(message.id, {
      ...(messageMap.get(message.id) ?? {}),
      ...message
    });
  });

  return Array.from(messageMap.values()).sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
  );
}

function ChatPage() {
  const navigate = useNavigate();
  const { logout, privateKey, token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [messagesByConversation, setMessagesByConversation] = useState({});
  const [unreadCounts, setUnreadCounts] = useState({});
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const selectedUserIdRef = useRef(selectedUserId);

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const selectedUser = useMemo(
    () => users.find((candidate) => Number(candidate.id) === Number(selectedUserId)) ?? null,
    [selectedUserId, users]
  );

  const safeDecryptMessage = useCallback(
    async (message) => {
      try {
        const plainText = await decryptTextMessage(message, privateKey, user.id);
        return {
          ...message,
          plainText
        };
      } catch (decryptionError) {
        return {
          ...message,
          plainText: '[Unable to decrypt on this device]'
        };
      }
    },
    [privateKey, user.id]
  );

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setError('');
    try {
      const nextUsers = await fetchUsers(token);
      setUsers(nextUsers);
      setSelectedUserId((currentSelectedUserId) => {
        if (currentSelectedUserId && nextUsers.some((candidate) => candidate.id === currentSelectedUserId)) {
          return currentSelectedUserId;
        }
        return nextUsers[0]?.id ?? null;
      });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoadingUsers(false);
    }
  }, [token]);

  const loadConversation = useCallback(
    async (otherUserId) => {
      if (!otherUserId) {
        return;
      }

      setLoadingMessages(true);
      setError('');
      try {
        const encryptedMessages = await fetchConversation(token, otherUserId);
        const decryptedMessages = await Promise.all(
          encryptedMessages.map((message) => safeDecryptMessage(message))
        );
        setMessagesByConversation((current) => ({
          ...current,
          [otherUserId]: mergeMessages(current[otherUserId], decryptedMessages)
        }));
        setUnreadCounts((current) => ({
          ...current,
          [otherUserId]: 0
        }));
      } catch (nextError) {
        setError(nextError.message);
      } finally {
        setLoadingMessages(false);
      }
    },
    [safeDecryptMessage, token]
  );

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!selectedUserId) {
      return;
    }

    void loadConversation(selectedUserId);
  }, [loadConversation, selectedUserId]);

  useEffect(() => {
    const socketClient = new ChatSocketClient();
    socketRef.current = socketClient;
    let active = true;

    async function handleIncomingMessage(message) {
      const decryptedMessage = await safeDecryptMessage(message);
      const otherParticipantId =
        Number(message.sender.id) === Number(user.id) ? message.recipient.id : message.sender.id;

      if (!active) {
        return;
      }

      setMessagesByConversation((current) => ({
        ...current,
        [otherParticipantId]: mergeMessages(current[otherParticipantId], decryptedMessage)
      }));

      if (Number(selectedUserIdRef.current) !== Number(otherParticipantId)) {
        setUnreadCounts((current) => ({
          ...current,
          [otherParticipantId]: (current[otherParticipantId] ?? 0) + 1
        }));
      }
    }

    socketClient
      .connect({
        token,
        onMessage: (message) => {
          void handleIncomingMessage(message);
        },
        onError: (message) => {
          if (active) {
            setError(message);
            setSocketReady(false);
          }
        }
      })
      .then(() => {
        if (active) {
          setSocketReady(true);
        }
      })
      .catch((connectionError) => {
        if (active) {
          setError(connectionError.message);
          setSocketReady(false);
        }
      });

    return () => {
      active = false;
      setSocketReady(false);
      void socketClient.disconnect();
    };
  }, [safeDecryptMessage, token, user.id]);

  async function handleSendMessage(plainText) {
    if (!selectedUser?.publicKey) {
      throw new Error('The selected user has not uploaded a public key yet');
    }

    const encryptedMessage = await encryptTextMessage(plainText, selectedUser.publicKey, user.publicKey);
    socketRef.current.sendMessage({
      recipientId: selectedUser.id,
      ...encryptedMessage
    });
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="chat-shell">
      <HeaderBar currentUser={user} socketReady={socketReady} onLogout={handleLogout} />
      <NoticeBanner variant="error" message={error} />
      <div className="chat-grid">
        {loadingUsers ? (
          <aside className="sidebar-panel">
            <p className="empty-state">Loading users...</p>
          </aside>
        ) : (
          <UserList
            users={users}
            selectedUserId={selectedUserId}
            unreadCounts={unreadCounts}
            onSelect={(nextUser) => {
              setSelectedUserId(nextUser.id);
              setUnreadCounts((current) => ({
                ...current,
                [nextUser.id]: 0
              }));
            }}
          />
        )}

        <section className="conversation-column">
          <ChatWindow
            messages={selectedUserId ? messagesByConversation[selectedUserId] ?? [] : []}
            currentUserId={user.id}
            selectedUser={selectedUser}
          />
          <div className="composer-wrapper">
            <NoticeBanner
              variant="info"
              message={
                selectedUser && !selectedUser.publicKey
                  ? 'This user cannot receive encrypted messages until they upload a public key.'
                  : loadingMessages
                    ? 'Refreshing encrypted conversation history...'
                    : ''
              }
            />
            <MessageComposer
              disabled={!selectedUser || !selectedUser.publicKey || !socketReady}
              onError={(message) => setError(message)}
              onSend={handleSendMessage}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

export default ChatPage;
