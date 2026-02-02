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
import EditProductionPage from './pages/admin/EditProductionPage';
import AddProductionPage from './pages/admin/AddProductionPage';
import WorkDetailPage from './pages/WorkDetailPage';
import InlineEditWorkPage from './pages/admin/InlineEditWorkPage';
import AddWorkPage from './pages/admin/AddWorkPage';
import PersonDetailPage from './pages/PersonDetailPage';
import InlineEditPersonPage from './pages/admin/InlineEditPersonPage';
import AddPersonPage from './pages/admin/AddPersonPage';
import InstitutionDetailPage from './pages/InstitutionDetailPage';
import InlineEditInstitutionPage from './pages/admin/InlineEditInstitutionPage';
import AddInstitutionPage from './pages/admin/AddInstitutionPage';
import ContactPage from './pages/ContactPage';
import SearchPage from './pages/SearchPage';
import ProtectedAIChatPage from './components/ai/ProtectedAIChatPage';
import AboutPage from './pages/AboutPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import RegistrationLinks from './pages/admin/RegistrationLinks';
import Reports from './pages/admin/Reports';
import AIManagement from './pages/admin/AIManagement';

import FormFieldsManagement from './pages/admin/FormFieldsManagement';
import BlogManagement from './pages/admin/BlogManagement';
import AboutContentManagement from './pages/admin/AboutContentManagement';
import DuplicateDetection from './pages/admin/DuplicateDetection';
import ImageManagementPage from './pages/admin/ImageManagementPage';
import AdminNotifications from './pages/admin/AdminNotifications';
import VocabularyManagement from './pages/admin/VocabularyManagement';
import DesignPage from './pages/admin/DesignPage';
import DatabaseSync from './pages/admin/DatabaseSync';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import EditorDashboard from './pages/EditorDashboard';
import { AdminRoute, EditorRoute } from './components/auth/ProtectedRoute';
import FloatingAIChat from './components/ai/FloatingAIChat';
import BackToTop from './components/common/BackToTop';

function App() {
  const { loading } = useAuth();
  
  // Only show loading if auth is loading, not AI loading (AI can load in background)
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-sky-500"></div>
      </div>
    );
  }
  return (
    <Router 
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow">
          <Routes>            <Route path="/" element={<HomePage />} />
              {/* Spectacole Routes */}
            <Route path="/spectacole" element={<ProductionsPage />} />
            
            {/* Spectacole - Protected routes (Editor/Admin only) - Must come before :id routes */}
            <Route path="/spectacole/nou" element={
              <EditorRoute>
                <AddProductionPage />
              </EditorRoute>
            } />
            <Route path="/spectacole/:id/edit" element={
              <EditorRoute>
                <EditProductionPage />
              </EditorRoute>
            } />
            
            {/* Spectacole - Public dynamic routes (must come after specific routes) */}
            <Route path="/spectacole/:id" element={<ProductionDetailPage />} />
              {/* Lucrari Routes */}
            <Route path="/lucrari" element={<WorksPage />} />
            
            {/* Lucrari - Protected routes (Editor/Admin only) - Must come before :id routes */}
            <Route path="/lucrari/nou" element={
              <EditorRoute>
                <AddWorkPage />
              </EditorRoute>
            } />
            <Route path="/lucrari/:id/edit" element={
              <EditorRoute>
                <InlineEditWorkPage />
              </EditorRoute>
            } />
            
            {/* Lucrari - Public dynamic routes (must come after specific routes) */}
            <Route path="/lucrari/:id" element={<WorkDetailPage />} />
              {/* Persoane Routes */}
            <Route path="/persoane" element={<PersonsPage />} />
            
            {/* Persoane - Protected routes (Editor/Admin only) - Must come before :id routes */}
            <Route path="/persoane/nou" element={
              <EditorRoute>
                <AddPersonPage />
              </EditorRoute>
            } />
            <Route path="/persoane/:id/edit" element={
              <EditorRoute>
                <InlineEditPersonPage />
              </EditorRoute>
            } />
            
            {/* Persoane - Public dynamic routes (must come after specific routes) */}
            <Route path="/persoane/:id" element={<PersonDetailPage />} />
            
            {/* Institutii - Public routes */}
            <Route path="/institutii" element={<InstitutionsPage />} />
            <Route path="/institutii/:id" element={<InstitutionDetailPage />} />
            {/* FIX #10: Organization routes (unified with institutions) */}
            <Route path="/institutii/organizatie/:id" element={<InstitutionDetailPage isOrganization={true} />} />
            
            {/* Institutii - Protected routes (Editor/Admin only) */}
            <Route path="/institutii/nou" element={
              <EditorRoute>
                <AddInstitutionPage />
              </EditorRoute>
            } />
            <Route path="/institutii/:id/edit" element={
              <EditorRoute>
                <InlineEditInstitutionPage />
              </EditorRoute>
            } />
            {/* FIX #10: Organization edit route */}
            <Route path="/institutii/organizatie/:id/edit" element={
              <EditorRoute>
                <InlineEditInstitutionPage isOrganization={true} />
              </EditorRoute>
            } /><Route path="/contact" element={<ContactPage />} />
            <Route path="/despre-noi" element={<AboutPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/ai-chat" element={<ProtectedAIChatPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} /><Route path="/admin" element={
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
            } />            <Route path="/admin/ai" element={
              <AdminRoute>
                <AIManagement />
              </AdminRoute>
            } />
            <Route path="/admin/design" element={
              <AdminRoute>
                <DesignPage />
              </AdminRoute>
            } />
            <Route path="/admin/blog" element={
              <AdminRoute>
                <BlogManagement />
              </AdminRoute>
            } /><Route path="/admin/form-fields" element={
              <AdminRoute>
                <FormFieldsManagement />
              </AdminRoute>
            } />            <Route path="/admin/about-content" element={
              <AdminRoute>
                <AboutContentManagement />
              </AdminRoute>
            } />            <Route path="/admin/duplicates" element={
              <AdminRoute>
                <DuplicateDetection />
              </AdminRoute>            } />
            <Route path="/admin/image-management" element={
              <AdminRoute>
                <ImageManagementPage />
              </AdminRoute>
            } />
            <Route path="/admin/notifications" element={
              <AdminRoute>
                <AdminNotifications />
              </AdminRoute>
            } />            <Route path="/admin/vocabulary" element={
              <AdminRoute>
                <VocabularyManagement />
              </AdminRoute>
            } />
            <Route path="/admin/database-sync" element={
              <AdminRoute>
                <DatabaseSync />
              </AdminRoute>
            } />

            <Route path="/editor" element={
              <EditorRoute>
                <EditorDashboard />
              </EditorRoute>
            } />
            
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forbidden" element={
              <div className="container mx-auto mt-8 px-4">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-2xl mx-auto">
                  <h4 className="font-bold text-lg mb-2">Acces Interzis</h4>
                  <p className="mb-2">Nu aveți permisiunea de a accesa această resursă.</p>
                  <p className="mb-4">Acest lucru poate fi cauzat de:</p>
                  <ul className="list-disc ml-6 mb-4">
                    <li>Lipsa permisiunilor necesare</li>
                    <li>Sesiune expirată</li>
                    <li>Restricții de acces bazate pe rol</li>
                  </ul>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => window.history.back()} 
                      className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
                    >
                      Înapoi
                    </button>
                    <a 
                      href="/" 
                      className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                    >
                      Acasă
                    </a>
                  </div>
                </div>
              </div>            } />
              {/* Explicit 404 route for redirects from apiClient */}
            <Route path="/404" element={
              <div>
                <script>
                  {console.log('🚨 App.js - 404 Route triggered:', {
                    currentPath: window.location.pathname,
                    currentUrl: window.location.href,
                    referrer: document.referrer,
                    timestamp: new Date().toISOString(),
                    userAgent: navigator.userAgent
                  })}
                </script>
                <NotFoundPage />
              </div>
            } />
            
            {/* Catch-all route for any unmatched paths */}
            <Route path="*" element={
              <div>
                <script>
                  {console.log('🚨 App.js - Catch-all Route (*) triggered:', {
                    currentPath: window.location.pathname,
                    currentUrl: window.location.href,
                    referrer: document.referrer,
                    timestamp: new Date().toISOString(),
                    userAgent: navigator.userAgent
                  })}
                </script>
                <NotFoundPage />
              </div>
            } />
          </Routes>        </main>        <Footer />
        {/* Back to top button */}
        <BackToTop />
        {/* Floating AI Chat - available on all pages when AI is enabled */}
        <FloatingAIChat />
      </div>
    </Router>
  );
}

export default App;