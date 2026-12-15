// LoginPage.jsx
// Email + password form with validation. Accounts are checked by the API (POST /api/auth/login).
// Students without an account go to /signup.

import { useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import AuthAside from '../components/AuthAside';
import { useNotifications } from '../context/NotificationContext';

// Very simple email check: something@something.something
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginPage() {
  const { user, login, sessionExpired } = useAuth();
  const location = useLocation();
  const { showToast } = useNotifications();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({}); // field errors, e.g. { email: 'Email is required.' }
  const [loginError, setLoginError] = useState(''); // wrong credentials message
  const [submitting, setSubmitting] = useState(false);

  // Logged in? Go to the page the user asked for before the login (ProtectedRoute put it in
  // location.state), or to the dashboard.
  // This also runs right after a successful login: login() sets the user,
  // this page re-renders, and this redirect runs.
  if (user) {
    return <Navigate to={location.state?.from ?? '/'} replace />;
  }

  // Returns an object with one message per invalid field (empty object = valid).
  const validate = () => {
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email.trim())) newErrors.email = 'Enter a valid email address.';
    if (!password) newErrors.password = 'Password is required.';
    return newErrors;
  };

  const doLogin = async () => {
    setSubmitting(true);
    setLoginError('');
    try {
      const loggedUser = await login(email, password);
      showToast(`Welcome back, ${loggedUser.firstName}!`, 'success');
      // No navigate() needed: the user is now set, so the redirect at the top of this page runs.
    } catch (error) {
      setLoginError(error.message); // the server's message, e.g. "Wrong email or password."
      setSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault(); // stop the browser from reloading the page
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      doLogin();
    }
  };

  return (
    <div className="login-page">
      {/* Left: the form. Right: the blue band (AuthAside, hidden on phones). */}
      <main className="login-page__main">
      <div className="login-card">
        <div className="login-card__brand">
          <span className="app-logo" aria-hidden="true">S</span>
          SMU Journey+
        </div>
        <h1 className="login-card__title">Log in</h1>
        <p className="login-card__lead">Use your MedTech email and password.</p>

        {sessionExpired && !loginError && (
          <Alert variant="warning">Your session has expired. Please log in again.</Alert>
        )}
        {loginError && <Alert variant="danger">{loginError}</Alert>}

        {/* noValidate: we do our own validation instead of the browser's */}
        <Form noValidate onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="loginEmail">
            <Form.Label>Email</Form.Label>
            <Form.Control
              type="email"
              placeholder="firstname.lastname@medtech.tn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              isInvalid={!!errors.email}
              autoComplete="username"
            />
            <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-4" controlId="loginPassword">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              isInvalid={!!errors.password}
              autoComplete="current-password"
            />
            <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
          </Form.Group>

          <Button type="submit" variant="primary" className="w-100" disabled={submitting}>
            {submitting ? <Spinner size="sm" animation="border" /> : 'Log in'}
          </Button>
        </Form>

        <p className="auth-switch">
          No account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
      </main>

      <AuthAside />
    </div>
  );
}

export default LoginPage;
