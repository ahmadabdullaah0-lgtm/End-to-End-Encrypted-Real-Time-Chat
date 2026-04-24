import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import NoticeBanner from '../components/NoticeBanner';
import { useAuth } from '../context/AuthContext';

function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, register } = useAuth();
  const [formState, setFormState] = useState({
    username: '',
    displayName: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (formState.password !== formState.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register({
        username: formState.username,
        displayName: formState.displayName,
        password: formState.password
      });
      navigate('/', { replace: true });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">Client-generated RSA keys</p>
        <h1>Create your encrypted identity</h1>
        <p className="auth-copy">
          Registration creates your account, generates an RSA key pair in the browser, and uploads only the public key.
        </p>
        <NoticeBanner variant="error" message={error} />
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Display name
            <input
              type="text"
              value={formState.displayName}
              onChange={(event) => setFormState((current) => ({ ...current, displayName: event.target.value }))}
              required
            />
          </label>
          <label>
            Username
            <input
              type="text"
              value={formState.username}
              onChange={(event) => setFormState((current) => ({ ...current, username: event.target.value }))}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={formState.password}
              onChange={(event) => setFormState((current) => ({ ...current, password: event.target.value }))}
              required
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              value={formState.confirmPassword}
              onChange={(event) =>
                setFormState((current) => ({ ...current, confirmPassword: event.target.value }))
              }
              required
            />
          </label>
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'Creating secure profile...' : 'Register'}
          </button>
        </form>
        <p className="auth-footer">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;

