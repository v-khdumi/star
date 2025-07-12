import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';

// Test imports one by one
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import ProductionsPage from './pages/ProductionsPage';
import PersonsPage from './pages/PersonsPage';
import InstitutionsPage from './pages/InstitutionsPage';

function TestApp() {
  console.log('TestApp: All imports successful');
  
  return (
    <Router>
      <div>
        <h1>Test App - All components imported successfully</h1>
        <div>Header: {typeof Header}</div>
        <div>Footer: {typeof Footer}</div>
        <div>useAuth: {typeof useAuth}</div>
        <div>HomePage: {typeof HomePage}</div>
        <div>ProductionsPage: {typeof ProductionsPage}</div>
        <div>PersonsPage: {typeof PersonsPage}</div>
        <div>InstitutionsPage: {typeof InstitutionsPage}</div>
      </div>
    </Router>
  );
}

export default TestApp;
