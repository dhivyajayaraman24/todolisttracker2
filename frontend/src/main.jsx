import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

const rootElement = document.getElementById('root');

createRoot(rootElement).render(createElement(StrictMode, null, createElement(App)));
