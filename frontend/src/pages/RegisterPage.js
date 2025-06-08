import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StandardForm, StandardInput, StandardButton, StandardAlert, StandardCard } from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (formData.password !== formData.confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }
    
    try {
      // In a real implementation this would call your registration API
      console.log('Registration attempt with:', formData);
      navigate('/login');
    } catch (err) {
      setError('Înregistrarea a eșuat. Încercați din nou.');
    }
  };  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Înregistrare' },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Înregistrare" 
      subtitle="Creează un cont nou pentru a accesa toate funcționalitățile"
      icon="fas fa-user-plus"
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
          <StandardForm onSubmit={handleSubmit} title="Înregistrare">
          <StandardInput
            label="Nume utilizator"
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            required
          />
          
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
            minLength="6"
          />
          
          <StandardInput
            label="Confirmare parolă"
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />
          
          <StandardButton 
            type="submit"
            variant="primary"
            size="large"
            fullWidth            >
              Înregistrare
            </StandardButton>
          </StandardForm>
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default RegisterPage;