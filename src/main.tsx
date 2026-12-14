import './zodSetup';
import { watchTheme } from './preferences/theme';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/jost/latin-400.css';
import '@fontsource/jost/latin-600.css';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element in index.html');

watchTheme();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
