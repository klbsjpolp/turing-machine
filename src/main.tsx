import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cinzel-decorative/latin-700.css';
import '@fontsource/im-fell-english/latin-400.css';
import App from './App.tsx';
import './index.css';
import { initializeUpdates } from './lib/updates';

initializeUpdates();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
