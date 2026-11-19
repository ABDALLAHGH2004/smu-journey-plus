// main.jsx
// Entry point: loads the CSS, seeds the fake data, and wraps the app with
// the router and the two contexts (Auth first, because Notifications needs the user).

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css'; // Bootstrap first...
import './styles/global.css'; // ...then our styles, so they can override Bootstrap

import { seedIfNeeded } from './services/seed';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import App from './App';

// Put the fake data in localStorage the first time the app runs.
seedIfNeeded();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <App />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
