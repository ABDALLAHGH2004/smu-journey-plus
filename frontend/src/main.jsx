// main.jsx
// Entry point: loads the CSS, loads the rules from the server (GET /api/config), then shows
// the app wrapped in the router and the two contexts (Auth first, Notifications needs the user).

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css'; // Bootstrap first...
import './styles/global.css'; // ...then our styles, so they can override Bootstrap

import { loadConfig } from './services/config';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import App from './App';

const root = createRoot(document.getElementById('root'));

// The pages need the rules (pass mark, request flow...) before they can show anything,
// so we wait for them first. If the server can't be reached, we say so clearly.
loadConfig()
  .then(() => {
    root.render(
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
  })
  .catch(() => {
    root.render(
      <div className="server-down">
        <h1 className="h4">SMU Journey+ can't reach the server</h1>
        <p>Start the API with <code>npm run dev</code> (and MongoDB), then try again.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  });
