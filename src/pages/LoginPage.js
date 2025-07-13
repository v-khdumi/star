import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { StandardForm, StandardInput, StandardButton, StandardAlert, StandardCard } from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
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
      
      // Log pentru debugging
      console.log('Login successful:', userData);
      
      // Redirect based on user role
      if (userData.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError('Autentificare eșuată. Verificați email-ul și parola.');
      console.error('Login error:', err);
    }
  };  const breadcrumbs = [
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
          />
          
          <StandardButton 
            type="submit"
            variant="primary"
            size="large"
            fullWidth          >
            Autentificare
          </StandardButton>
        </StandardForm>
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default LoginPage;