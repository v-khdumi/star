import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { StandardForm, StandardInput, StandardButton, StandardAlert, StandardCard } from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import ChangePasswordModal from '../components/auth/ChangePasswordModal';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
    const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Log pentru debugging
    console.log('Login attempt:', { email: formData.email, password: formData.password });
      try {
      const userData = await login(formData.email, formData.password);
      console.log('Login response:', userData);      // Check if login was successful
      if (userData.success) {
        // Check if password change is required
        if (userData.passwordChangeRequired) {
          console.log('⚠️ Password change required for user - showing modal');
          setShowPasswordModal(true);
          return; // Don't navigate, show the password change modal instead
        }
        
        // Normal redirect based on user role
        if (userData.user?.role === 'admin' || userData.user?.role === 'Administrator') {
          navigate('/admin');
        } else if (userData.user?.role === 'editor' || userData.user?.role === 'Editor' || userData.user?.role === 'moderator' || userData.user?.role === 'Moderator') {
          navigate('/editor');
        } else {
          navigate('/');
        }
      } else {
        // Login failed
        setError(userData.message || 'Autentificare eșuată. Verificați email-ul și parola.');
      }
    } catch (err) {
      setError('Autentificare eșuată. Verificați email-ul și parola.');
      console.error('Login error:', err);
    }
  };

  const handlePasswordChangeSuccess = () => {
    setShowPasswordModal(false);
    // After successful password change, redirect based on user role from localStorage
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');
    const userRole = userData.user?.role;
    
    if (userRole === 'admin' || userRole === 'Administrator') {
      navigate('/admin');
    } else if (userRole === 'editor' || userRole === 'Editor' || userRole === 'moderator' || userRole === 'Moderator') {
      navigate('/editor');
    } else {
      navigate('/');
    }
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Autentificare' },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Autentificare" 
      subtitle="Accesează contul tău pentru a gestiona conținutul"
      icon="fas fa-sign-in-alt"
      breadcrumbs={breadcrumbs}    >
      <div className="max-w-md mx-auto">        {error && (
          <StandardAlert 
            variant="error" 
            dismissible
            onDismiss={() => setError('')}
            className="mb-4"
          >
            {error}
          </StandardAlert>
        )}
        
        <StandardCard>
          <StandardForm onSubmit={handleSubmit} title="Autentificare">
          <StandardInput
            label="Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          
          <StandardInput
            label="Parolă"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
          />            <StandardButton 
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
          >
            Autentificare
          </StandardButton>
        </StandardForm>        </StandardCard>
      </div>
      
      {/* Password Change Modal - appears automatically for temporary passwords */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onPasswordChanged={handlePasswordChangeSuccess}
        isRequired={true}
      />
    </StandardPageLayout>
  );
};

export default LoginPage;
