// LoginPage.jsx
// Email + password form with validation. Accounts are checked by the API (POST /api/auth/login).
// Students without an account go to /signup.

import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

// Very simple email check: something@something.something
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useNotifications();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({}); // field errors, e.g. { email: 'Email is required.' }
  const [loginError, setLoginError] = useState(''); // wrong credentials message
  const [submitting, setSubmitting] = useState(false);

  // Logged in? Go to the dashboard.
  // This also runs right after a successful login: login() sets the user,
  // this page re-renders, and this redirect sends us to the dashboard.
  if (user) {
    return <Navigate to="/" replace />;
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
      <div className="login-card card-surface">
        <div className="text-center mb-4">
          <div className="login-card__logo app-logo">SMU</div>
          <h1 className="h3 mb-1">
            SMU Journey<span className="text-accent">+</span>
          </h1>
          <p className="text-muted-custom mb-0">Sign in with your MedTech account</p>
        </div>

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
    </div>
  );
}

export default LoginPage;
