import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import ProductionsPage from './pages/ProductionsPage';
import WorksPage from './pages/WorksPage';
import PersonsPage from './pages/PersonsPage';
import InstitutionsPage from './pages/InstitutionsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';
import ProductionDetailPage from './pages/ProductionDetailPage';
import WorkDetailPage from './pages/WorkDetailPage';
import PersonDetailPage from './pages/PersonDetailPage';
import InstitutionDetailPage from './pages/InstitutionDetailPage';
import ContactPage from './pages/ContactPage';
import SearchPage from './pages/SearchPage';
import SearchTestPage from './pages/SearchTestPage';
import AiChatPage from './pages/AiChatPage';
import { useAIEnabled } from './hooks/useAIEnabled';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import RegistrationLinks from './pages/admin/RegistrationLinks';
import Reports from './pages/admin/Reports';
import AIManagement from './pages/admin/AIManagement';
import FormFieldsManagement from './pages/admin/FormFieldsManagement';
import BlogManagement from './pages/admin/BlogManagement';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import ModeratorDashboard from './pages/ModeratorDashboard';
import { AdminRoute, ModeratorRoute } from './components/auth/ProtectedRoute';

function App() {
  const { loading } = useAuth();
  const { aiEnabled } = useAIEnabled();
  
  // Only show loading if auth is loading, not AI loading (AI can load in background)
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <Router>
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
            <Route path="/persoane/:id" element={<PersonDetailPage />} />          <Route path="/institutii" element={<InstitutionsPage />} />          <Route path="/institutii/:id" element={<InstitutionDetailPage />} />          <Route path="/contact" element={<ContactPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/search-test" element={<SearchTestPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            {/* AI Chat route - only show if AI is enabled */}
            {aiEnabled && <Route path="/ai-chat" element={<AiChatPage />} />}<Route path="/admin" element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            } />
            <Route path="/admin/users" element={
              <AdminRoute>
                <UserManagement />
              </AdminRoute>
            } />
            <Route path="/admin/registration-links" element={
              <AdminRoute>
                <RegistrationLinks />
              </AdminRoute>
            } />          <Route path="/admin/reports" element={
              <AdminRoute>
                <Reports />
              </AdminRoute>
            } />          <Route path="/admin/ai" element={
              <AdminRoute>
                <AIManagement />
              </AdminRoute>
            } />
            <Route path="/admin/blog" element={
              <AdminRoute>
                <BlogManagement />
              </AdminRoute>
            } />
            <Route path="/admin/form-fields" element={
              <AdminRoute>
                <FormFieldsManagement />
              </AdminRoute>
            } />
            <Route path="/moderator" element={
              <ModeratorRoute>
                <ModeratorDashboard />
              </ModeratorRoute>
            } />
            {/* Temporarily comment out test routes to debug */}
            {/* <Route path="/test-ai" element={<TestAI />} />
            <Route path="/test-person-form" element={<TestPersonForm />} />
            <Route path="/test-simple-ai" element={<TestSimpleAI />} />
            <Route path="/test-direct-api" element={<TestDirectAPI />} /> */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;