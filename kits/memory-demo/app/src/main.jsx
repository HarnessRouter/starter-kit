import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { installWorkspaceScope } from './lib/workspace.js';
import 'reifyui/styles/chat.css';
import 'reifyui/styles/form.css';
import 'reifyui/styles/chip.css';
import './styles/tokens.css';
import './styles/app.css';

installWorkspaceScope();
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
