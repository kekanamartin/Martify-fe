import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { bootstrap } from './services/bootstrap';
import './styles/index.css';

// Live settings and categories are loaded first (see services/bootstrap.js).
bootstrap().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
