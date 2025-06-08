import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import ProductionsPage from './pages/ProductionsPage';
import ProductionDetailPage from './pages/ProductionDetailPage';
import WorksPage from './pages/WorksPage';
import WorkDetailPage from './pages/WorkDetailPage';
import PersonsPage from './pages/PersonsPage';
import PersonDetailPage from './pages/PersonDetailPage';
import InstitutionsPage from './pages/InstitutionsPage';
import InstitutionDetailPage from './pages/InstitutionDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ContactPage from './pages/ContactPage';

function App() {
  const { user, loading } = useAuth();
  
  // Temporary debug: always show the app regardless of loading state
  console.log('App.js: loading:', loading, 'user:', user);
  
  // Comment out loading check temporarily to debug
  // if (loading) {
  //   return (
  //     <div className="flex justify-center items-center h-screen">
  //       <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-blue-500"></div>
  //     </div>
  //   );
  // }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/spectacole" element={<ProductionsPage />} />
          <Route path="/spectacole/:id" element={<ProductionDetailPage />} />
          <Route path="/lucrari" element={<WorksPage />} />
          <Route path="/lucrari/:id" element={<WorkDetailPage />} />
          <Route path="/persoane" element={<PersonsPage />} />
          <Route path="/persoane/:id" element={<PersonDetailPage />} />
          <Route path="/institutii" element={<InstitutionsPage />} />
          <Route path="/institutii/:id" element={<InstitutionDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />          <Route 
            path="/admin/*" 
            element={
              <ProtectedRoute requiredRoles={['admin', 'moderator']}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;