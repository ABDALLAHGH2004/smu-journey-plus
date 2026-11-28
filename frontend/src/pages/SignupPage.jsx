// SignupPage.jsx
// Students create their own account here (POST /api/auth/signup).
// Professors and admins can't sign up: the university creates their accounts (backend seed).
// Same look as the Login page. Validation is done twice:
//   - here, to show clear messages under each field right away,
//   - and again on the server (the browser can never be trusted).

import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import AuthAside from '../components/AuthAside';
import { useNotifications } from '../context/NotificationContext';

// Same rules as the server (backend/controllers/authController.js).
const MEDTECH_EMAIL = /^[^\s@]+@medtech\.tn$/;
const MIN_PASSWORD_LENGTH = 8;

// MedTech engineering programs shown in the "Program" list.
const PROGRAMS = [
  'Computer Systems Engineering',
  'Software Engineering',
  'Renewable Energy Engineering',
];

// Years 1 to 5 of the engineering cycle.
const YEARS = [1, 2, 3, 4, 5];

// The form starts empty. One object for all fields = one state and one change handler.
const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  program: '',
  year: '',
  password: '',
  confirmPassword: '',
};

function SignupPage() {
  const { user, signup } = useAuth();
  const { showToast } = useNotifications();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [serverError, setServerError] = useState(''); // message sent back by the API
  const [submitting, setSubmitting] = useState(false);

  // Already logged in (or just signed up)? Go to the dashboard.
  if (user) {
    return <Navigate to="/" replace />;
  }

  // One handler for every field: the input's "name" says which field to update.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  // Returns an object with one message per invalid field (empty object = valid).
  const validate = () => {
    const newErrors = {};
    if (!form.firstName.trim()) newErrors.firstName = 'First name is required.';
    if (!form.lastName.trim()) newErrors.lastName = 'Last name is required.';
    if (!form.email.trim()) newErrors.email = 'Email is required.';
    else if (!MEDTECH_EMAIL.test(form.email.trim().toLowerCase()))
      newErrors.email = 'Use your MedTech email (…@medtech.tn).';
    if (!form.program) newErrors.program = 'Choose your program.';
    if (!form.year) newErrors.year = 'Choose your year.';
    if (form.password.length < MIN_PASSWORD_LENGTH)
      newErrors.password = `At least ${MIN_PASSWORD_LENGTH} characters.`;
    if (form.confirmPassword !== form.password)
      newErrors.confirmPassword = 'The two passwords are different.';
    return newErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault(); // stop the browser from reloading the page
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      // confirmPassword is only checked here: the server doesn't need it.
      const newUser = await signup({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        program: form.program,
        year: Number(form.year),
        password: form.password,
      });
      showToast(`Welcome to SMU Journey+, ${newUser.firstName}!`, 'success');
      // No navigate() needed: the user is set, so the redirect at the top of this page runs.
    } catch (error) {
      setServerError(error.message); // e.g. "An account with this email already exists."
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left: the form. Right: the blue band (AuthAside, hidden on phones). */}
      <main className="login-page__main">
      <div className="login-card login-card--wide">
        <div className="login-card__brand">
          <span className="app-logo" aria-hidden="true">S</span>
          SMU Journey+
        </div>
        <h1 className="login-card__title">Create your account</h1>
        <p className="login-card__lead">For MedTech students. Staff accounts are created by the university.</p>

        {serverError && <Alert variant="danger">{serverError}</Alert>}

        {/* noValidate: we do our own validation instead of the browser's */}
        <Form noValidate onSubmit={handleSubmit}>
          {/* xs={12} sm={6}: one column on phones, two side by side from 576px */}
          <Row>
            <Col xs={12} sm={6}>
              <Form.Group className="mb-3" controlId="signupFirstName">
                <Form.Label>First name</Form.Label>
                <Form.Control
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  isInvalid={!!errors.firstName}
                  autoComplete="given-name"
                />
                <Form.Control.Feedback type="invalid">{errors.firstName}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Group className="mb-3" controlId="signupLastName">
                <Form.Label>Last name</Form.Label>
                <Form.Control
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  isInvalid={!!errors.lastName}
                  autoComplete="family-name"
                />
                <Form.Control.Feedback type="invalid">{errors.lastName}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="signupEmail">
            <Form.Label>MedTech email</Form.Label>
            <Form.Control
              type="email"
              name="email"
              placeholder="firstname.lastname@medtech.tn"
              value={form.email}
              onChange={handleChange}
              isInvalid={!!errors.email}
              autoComplete="username"
            />
            <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
          </Form.Group>

          <Row>
            <Col xs={12} sm={7}>
              <Form.Group className="mb-3" controlId="signupProgram">
                <Form.Label>Program</Form.Label>
                <Form.Select
                  name="program"
                  value={form.program}
                  onChange={handleChange}
                  isInvalid={!!errors.program}
                >
                  <option value="">Choose…</option>
                  {PROGRAMS.map((program) => (
                    <option key={program} value={program}>
                      {program}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.program}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col xs={12} sm={5}>
              <Form.Group className="mb-3" controlId="signupYear">
                <Form.Label>Year</Form.Label>
                <Form.Select
                  name="year"
                  value={form.year}
                  onChange={handleChange}
                  isInvalid={!!errors.year}
                >
                  <option value="">Choose…</option>
                  {YEARS.map((year) => (
                    <option key={year} value={year}>
                      Year {year}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.year}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="signupPassword">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password"
              name="password"
              placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              value={form.password}
              onChange={handleChange}
              isInvalid={!!errors.password}
              autoComplete="new-password"
            />
            <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-4" controlId="signupConfirmPassword">
            <Form.Label>Confirm password</Form.Label>
            <Form.Control
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              isInvalid={!!errors.confirmPassword}
              autoComplete="new-password"
            />
            <Form.Control.Feedback type="invalid">{errors.confirmPassword}</Form.Control.Feedback>
          </Form.Group>

          <Button type="submit" variant="primary" className="w-100" disabled={submitting}>
            {submitting ? <Spinner size="sm" animation="border" /> : 'Create account'}
          </Button>
        </Form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
      </main>

      <AuthAside />
    </div>
  );
}

export default SignupPage;
