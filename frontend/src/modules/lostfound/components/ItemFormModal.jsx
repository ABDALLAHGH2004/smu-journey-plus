// ItemFormModal.jsx
// Modal form to post a new item OR edit an existing one.
// The page shows it with {showForm && <ItemFormModal ... />}, so the component is created
// fresh each time it opens and useState starts from the right values.
// The photo is sent as a real file to the server (saved in backend/uploads/).
// For a FOUND item we also ask who found it: "I found it" (default) or someone else's name.
// Props:
//   item    - the item to edit, or null to post a new one
//   onSave  - async onSave(data). If it throws, the error is shown in the form.
//   onClose - close without saving

import { useState, useRef } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { CATEGORIES, PLACES } from '../constants';
import { todayString } from '../../../utils/dates';
import { MAX_UPLOAD_MB, MAX_UPLOAD_SIZE, IMAGE_TYPES } from '../../../services/config';

function ItemFormModal({ item, onSave, onClose }) {
  const isEdit = item !== null;

  // One state object for all the fields. When editing, start from the item's values.
  const [form, setForm] = useState({
    type: item ? item.type : 'lost',
    title: item ? item.title : '',
    description: item ? item.description : '',
    category: item ? item.category : '',
    place: item ? item.place : '',
    date: item ? item.date : todayString(),
    // Who found it (FOUND items only): 'me' or 'other' + the name typed in finderText.
    finderChoice: item && item.type === 'found' && !item.finderIsPoster ? 'other' : 'me',
    finderText: item && item.type === 'found' && !item.finderIsPoster ? item.finderName : '',
  });
  // Photo: photoFile = the new file chosen (sent to the server),
  // preview = what we show (the current photo's URL, or the new file read as an image).
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview] = useState(item ? item.photo : null);
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [saveError, setSaveError] = useState(''); // error from the server (e.g. photo too big)
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null); // lets us clear the file input

  // Change one field: handleChange('title', 'Keys') -> copy the form with the new value.
  const handleChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  // Photo: check it, keep the File for the upload, and read it to show a preview.
  // (The server checks the type and the size limit again: the browser can be bypassed.)
  const handlePhotoChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      setErrors((current) => ({ ...current, photo: 'Please choose an image (JPG, PNG, WebP or GIF).' }));
      event.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      setErrors((current) => ({ ...current, photo: `The photo is too big (max ${MAX_UPLOAD_MB} MB).` }));
      event.target.value = ''; // clear the input so the same file can be picked again later
      return;
    }

    setPhotoFile(file);
    setErrors((current) => ({ ...current, photo: undefined }));

    // FileReader turns the file into a "data:image/png;base64,..." text an <img> can show.
    // onload runs when the file has been read (reading is asynchronous).
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPreview(null);
    fileInputRef.current.value = '';
  };

  const validate = () => {
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = 'Title is required.';
    if (!form.category) newErrors.category = 'Choose a category.';
    if (!form.place) newErrors.place = 'Choose a place.';
    if (!form.date) newErrors.date = 'Date is required.';
    // 'YYYY-MM-DD' texts can be compared directly
    else if (form.date > todayString()) newErrors.date = 'The date cannot be in the future.';
    if (form.type === 'found' && form.finderChoice === 'other' && !form.finderText.trim()) {
      newErrors.finderText = 'Who found it? (name or MedTech email)';
    }
    return newErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        type: form.type,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        place: form.place,
        date: form.date,
        // '' = "I found it" (the server then records the poster as the finder)
        finder: form.type === 'found' && form.finderChoice === 'other' ? form.finderText.trim() : '',
        photoFile, // the new photo, or null
        removePhoto: isEdit && item.photo && !preview, // the old photo was removed
      });
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{isEdit ? 'Edit item' : 'Post an item'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Form.Group className="mb-3">
            <Form.Label className="d-block">I…</Form.Label>
            <Form.Check
              inline
              type="radio"
              id="type-lost"
              label="lost something"
              checked={form.type === 'lost'}
              onChange={() => handleChange('type', 'lost')}
            />
            <Form.Check
              inline
              type="radio"
              id="type-found"
              label="found something"
              checked={form.type === 'found'}
              onChange={() => handleChange('type', 'found')}
            />
          </Form.Group>

          {/* Only for a FOUND item: who found it? */}
          {form.type === 'found' && (
            <Form.Group className="mb-3 lf-finder">
              <Form.Label className="d-block">Who found it?</Form.Label>
              <Form.Check
                inline
                type="radio"
                id="finder-me"
                label="I found it"
                checked={form.finderChoice === 'me'}
                onChange={() => handleChange('finderChoice', 'me')}
              />
              <Form.Check
                inline
                type="radio"
                id="finder-other"
                label="Someone else"
                checked={form.finderChoice === 'other'}
                onChange={() => handleChange('finderChoice', 'other')}
              />
              {form.finderChoice === 'other' && (
                <>
                  <Form.Control
                    className="mt-2"
                    value={form.finderText}
                    onChange={(e) => handleChange('finderText', e.target.value)}
                    placeholder="Name, or their @medtech.tn email"
                    maxLength={100}
                    isInvalid={!!errors.finderText}
                    aria-label="Who found it"
                  />
                  <Form.Control.Feedback type="invalid">{errors.finderText}</Form.Control.Feedback>
                </>
              )}
            </Form.Group>
          )}

          <Form.Group className="mb-3" controlId="itemTitle">
            <Form.Label>Title *</Form.Label>
            <Form.Control
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g. Black backpack"
              maxLength={80}
              isInvalid={!!errors.title}
            />
            <Form.Control.Feedback type="invalid">{errors.title}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3" controlId="itemDescription">
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Color, brand, anything that helps recognize it"
              maxLength={500}
            />
          </Form.Group>

          {/* 3 columns on desktop, 1 column on phones */}
          <Row className="g-3 mb-3">
            <Col md={4}>
              <Form.Group controlId="itemCategory">
                <Form.Label>Category *</Form.Label>
                <Form.Select
                  value={form.category}
                  onChange={(e) => handleChange('category', e.target.value)}
                  isInvalid={!!errors.category}
                >
                  <option value="">Choose…</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.category}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="itemPlace">
                <Form.Label>Place *</Form.Label>
                <Form.Select
                  value={form.place}
                  onChange={(e) => handleChange('place', e.target.value)}
                  isInvalid={!!errors.place}
                >
                  <option value="">Choose…</option>
                  {PLACES.map((place) => (
                    <option key={place} value={place}>
                      {place}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.place}</Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="itemDate">
                <Form.Label>Date *</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date}
                  max={todayString()}
                  onChange={(e) => handleChange('date', e.target.value)}
                  isInvalid={!!errors.date}
                />
                <Form.Control.Feedback type="invalid">{errors.date}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group controlId="itemPhoto">
            <Form.Label>Photo (optional, max {MAX_UPLOAD_MB} MB)</Form.Label>
            <Form.Control
              type="file"
              accept={IMAGE_TYPES.join(',')}
              ref={fileInputRef}
              onChange={handlePhotoChange}
              isInvalid={!!errors.photo}
            />
            <Form.Control.Feedback type="invalid">{errors.photo}</Form.Control.Feedback>
          </Form.Group>

          {preview && (
            <div className="lf-photo-preview">
              <img src={preview} alt="Preview" />
              <Button variant="outline-danger" size="sm" onClick={removePhoto}>
                Remove photo
              </Button>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : isEdit ? 'Save changes' : 'Post item'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default ItemFormModal;
