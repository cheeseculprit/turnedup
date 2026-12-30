import '@fontsource-variable/rethink-sans';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { SessionProvider } from './session.jsx';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <SessionProvider><App /></SessionProvider>
  </BrowserRouter>,
);
