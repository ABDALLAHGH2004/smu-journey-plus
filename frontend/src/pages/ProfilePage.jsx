// ProfilePage.jsx  (/profile, every role)
// My account: edit my name (and, for a student, the program and the year), change my password.
// The email and the role can't be changed here: the server ignores them.

import { useState } from 'react';
import { Row, Col, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { changePassword } from '../services/authService';
import { PROGRAMS, YEARS, MIN_PASSWORD_LENGTH } from '../config/programs';
import PageHeader from '../components/PageHeader';

// ---------- 1. My information ----------
function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useNotifications();
  const isStudent = user.role === 'student';

  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    program: user.program || '',
    year: user.year || 1,
  });
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = {};
    if (!form.firstName.trim()) newErrors.firstName = 'First name is required.';
    if (!form.lastName.trim()) newErrors.lastName = 'Last name is required.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      // Only a student has a program and a year.
      const { firstName, lastName, program, year } = form;
      await updateProfile(isStudent ? { firstName, lastName, program, year } : { firstName, lastName });
      showToast('Profile saved.', 'success');
    } catch (error) {
      setSaveError(error.message);
    }
    setSaving(false);
  };

  return (
    <Form noValidate onSubmit={handleSubmit} className="card-surface h-100">
      <h2 className="details-title">My information</h2>
      {saveError && <Alert variant="danger">{saveError}</Alert>}

      <Form.Group className="mb-3" controlId="profileFirstName">
        <Form.Label>First name</Form.Label>
        <Form.Control
          name="firstName"
          value={form.firstName}
          onChange={handleChange}
          maxLength={50}
          isInvalid={!!errors.firstName}
          autoComplete="given-name"
        />
        <Form.Control.Feedback type="invalid">{errors.firstName}</Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3" controlId="profileLastName">
        <Form.Label>Last name</Form.Label>
        <Form.Control
          name="lastName"
          value={form.lastName}
          onChange={handleChange}
          maxLength={50}
          isInvalid={!!errors.lastName}
          autoComplete="family-name"
        />
        <Form.Control.Feedback type="invalid">{errors.lastName}</Form.Control.Feedback>
      </Form.Group>

      {isStudent && (
        <Row>
          <Col xs={12} sm={7}>
            <Form.Group className="mb-3" controlId="profileProgram">
              <Form.Label>Program</Form.Label>
              <Form.Select name="program" value={form.program} onChange={handleChange}>
                {PROGRAMS.map((program) => (
                  <option key={program} value={program}>
                    {program}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={12} sm={5}>
            <Form.Group className="mb-3" controlId="profileYear">
              <Form.Label>Year</Form.Label>
              <Form.Select name="year" value={form.year} onChange={handleChange}>
                {YEARS.map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
      )}

      <Form.Group className="mb-4" controlId="profileEmail">
        <Form.Label>MedTech email</Form.Label>
        <Form.Control value={user.email} readOnly disabled />
        <Form.Text>Your email is your login: only the university can change it.</Form.Text>
      </Form.Group>

      <Button type="submit" variant="primary" disabled={saving}>
        {saving ? <Spinner size="sm" animation="border" /> : 'Save profile'}
      </Button>
    </Form>
  );
}

// ---------- 2. My password ----------
const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

function PasswordForm() {
  const { showToast } = useNotifications();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(''); // e.g. "Your current password is wrong."
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = {};
    if (!form.currentPassword) newErrors.currentPassword = 'Type your current password.';
    if (form.newPassword.length < MIN_PASSWORD_LENGTH) newErrors.newPassword = `At least ${MIN_PASSWORD_LENGTH} characters.`;
    if (form.confirmPassword !== form.newPassword) newErrors.confirmPassword = 'The two passwords are different.';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_PASSWORDS);
      showToast('Password changed.', 'success');
    } catch (error) {
      setSaveError(error.message);
    }
    setSaving(false);
  };

  // The 3 fields are the same, only the name and the label change.
  const fields = [
    { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
    { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
    { name: 'confirmPassword', label: 'Confirm the new password', autoComplete: 'new-password' },
  ];

  return (
    <Form noValidate onSubmit={handleSubmit} className="card-surface h-100">
      <h2 className="details-title">Password</h2>
      {saveError && <Alert variant="danger">{saveError}</Alert>}

      {fields.map((field) => (
        <Form.Group key={field.name} className="mb-3" controlId={field.name}>
          <Form.Label>{field.label}</Form.Label>
          <Form.Control
            type="password"
            name={field.name}
            value={form[field.name]}
            onChange={handleChange}
            maxLength={72}
            isInvalid={!!errors[field.name]}
            autoComplete={field.autoComplete}
          />
          <Form.Control.Feedback type="invalid">{errors[field.name]}</Form.Control.Feedback>
        </Form.Group>
      ))}

      <Button type="submit" variant="outline-primary" disabled={saving}>
        {saving ? <Spinner size="sm" animation="border" /> : 'Change password'}
      </Button>
    </Form>
  );
}

function ProfilePage() {
  return (
    <>
      <PageHeader title="My profile" subtitle="Your information and your password." />
      <Row className="g-3">
        <Col lg={6}>
          <ProfileForm />
        </Col>
        <Col lg={6}>
          <PasswordForm />
        </Col>
      </Row>
    </>
  );
}

export default ProfilePage;
