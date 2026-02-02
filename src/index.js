import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/detail-pages.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ColorProvider } from './context/ColorContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  // <React.StrictMode>
    <AuthProvider>
      <ColorProvider>
        <App />
      </ColorProvider>
    </AuthProvider>
  // </React.StrictMode>
);