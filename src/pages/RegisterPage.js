import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { StandardForm, StandardInput, StandardButton, StandardAlert, StandardCard } from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import apiAdapter from '../services/apiAdapter';

const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const registrationToken = searchParams.get('token');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution_id: '',
    registration_token: registrationToken || ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);  const [institutions, setInstitutions] = useState([]);
  const [tokenInfo, setTokenInfo] = useState(null);
  const [loadingInstitutions, setLoadingInstitutions] = useState(false);
  const navigate = useNavigate();useEffect(() => {
    // Load institutions for dropdown
    fetchInstitutions();
    
    // If registration token exists, validate and get info
    if (registrationToken) {
      validateRegistrationToken();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registrationToken]);  const fetchInstitutions = async () => {
    setLoadingInstitutions(true);
    try {
      const response = await apiAdapter.getInstitutions({ limit: 1000 });
      if (response.success) {
        // Handle different API response structures
        let allInstitutions = [];
        if (Array.isArray(response.data)) {
          allInstitutions = response.data;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          allInstitutions = response.data.data; // Backend structure: {success: true, data: [...]}
        } else if (response.data?.institutions && Array.isArray(response.data.institutions)) {
          allInstitutions = response.data.institutions; // Alternative structure
        } else {
          allInstitutions = [];
        }
        
        console.log('🏛️ Fetched institutions for registration:', allInstitutions.length);
        setInstitutions(allInstitutions);
      }
    } catch (err) {
      console.error('Error fetching institutions:', err);
      setInstitutions([]); // Ensure it's always an array
    } finally {
      setLoadingInstitutions(false);
    }
  };

  const validateRegistrationToken = async () => {
    try {
      const response = await apiAdapter.validateRegistrationToken(registrationToken);
      if (response.success) {
        setTokenInfo(response.data);
        // Pre-fill institution if token is linked to one
        if (response.data.institution_id) {
          setFormData(prev => ({ 
            ...prev, 
            institution_id: response.data.institution_id 
          }));
        }
      } else {
        // Use the error message from backend if available
        setError(response.error || 'Link-ul de înregistrare este invalid sau a expirat.');
      }
    } catch (err) {
      console.error('Error validating token:', err);
      // Try to extract error message from backend response
      const errorMessage = err?.response?.data?.error || 'Eroare la validarea link-ului de înregistrare.';
      setError(errorMessage);
    }
  };
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (formData.password !== formData.confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }

    if (!registrationToken && !formData.institution_id) {
      setError('Selectarea unei instituții este obligatorie.');
      return;
    }    setLoading(true);
    
    try {
      // Split name into first_name and last_name
      const nameParts = formData.name.trim().split(' ');
      const first_name = nameParts[0] || '';
      const last_name = nameParts.slice(1).join(' ') || '';
      
      // Build registration payload
      const registrationPayload = {
        first_name,
        last_name,
        email: formData.email,
        password: formData.password,
        registration_token: formData.registration_token
      };

      // Only include institution_id if it has a valid value
      // Don't send empty string or null if token already specifies institution
      if (formData.institution_id && formData.institution_id !== '') {
        registrationPayload.institution_id = formData.institution_id;
      }

      console.log('📝 Submitting registration:', {
        ...registrationPayload,
        password: '***', // Don't log password
        hasToken: !!formData.registration_token,
        hasInstitutionId: !!registrationPayload.institution_id
      });

      const response = await apiAdapter.register(registrationPayload);

      if (response.success) {
        if (registrationToken) {
          // Auto-approved registration via token
          setSuccess('Contul a fost creat cu succes! Te poți conecta acum.');
          setTimeout(() => navigate('/login'), 2000);
        } else {
          // Manual approval needed
          setSuccess('Cererea de înregistrare a fost trimisă! Vei fi notificat prin email când contul va fi aprobat.');
          setTimeout(() => navigate('/login'), 3000);
        }
      } else {
        setError(response.error || 'Înregistrarea a eșuat. Încercați din nou.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('Înregistrarea a eșuat. Încercați din nou.');
    } finally {
      setLoading(false);
    }
  };const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Înregistrare' },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Înregistrare" 
      subtitle="Creează un cont nou pentru a accesa toate funcționalitățile"
      icon="fas fa-user-plus"
      breadcrumbs={breadcrumbs}    >      <div className="max-w-md mx-auto">
        {error && (
          <StandardAlert 
            variant="error" 
            dismissible
            onDismiss={() => setError('')}
            className="mb-4"
          >
            {error}
          </StandardAlert>
        )}
        
        {success && (
          <StandardAlert 
            variant="success" 
            dismissible
            onDismiss={() => setSuccess('')}
            className="mb-4"
          >
            {success}
          </StandardAlert>
        )}

        {/* Token Info Display */}
        {tokenInfo && (
          <StandardCard className="mb-6">
            <div className="p-4 bg-green-50 border-l-4 border-green-400">
              <div className="flex">
                <div className="flex-shrink-0">
                  <i className="fas fa-check-circle text-green-400"></i>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-800">
                    Link de înregistrare valid
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>
                      Vei fi înregistrat ca <strong>{tokenInfo.role === 'admin' ? 'Administrator' : 'editor'}</strong>
                      {tokenInfo.institution && (
                        <span> pentru <strong>{tokenInfo.institution.name}</strong></span>
                      )}
                    </p>
                    <p className="mt-1">
                      Contul tău va fi aprobat automat după înregistrare.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </StandardCard>
        )}
        
        <StandardCard>
          <StandardForm onSubmit={handleSubmit} title="Înregistrare">            <StandardInput
              label="Nume complet"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              autoComplete="name"
            />
            
            <StandardInput
              label="Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
            />

            {/* Institution selection - only show if no token or token doesn't specify institution */}
            {(!registrationToken || (tokenInfo && !tokenInfo.institution_id)) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Instituție *
                </label>                <select
                  name="institution_id"
                  value={formData.institution_id}
                  onChange={handleChange}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  required
                  disabled={loadingInstitutions}
                >                  <option value="">
                    {loadingInstitutions ? 'Se încarcă instituțiile...' : 'Selectează instituția'}
                  </option>
                  {Array.isArray(institutions) && institutions.map(institution => (
                    <option key={institution.id} value={institution.id}>
                      {institution.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Selectează instituția pentru care vei fi editor
                </p>
              </div>
            )}

            {/* Show selected institution if pre-filled by token */}
            {tokenInfo && tokenInfo.institution && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Instituție
                </label>
                <div className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md text-gray-900">
                  {tokenInfo.institution.name}
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Instituția a fost pre-selectată prin link-ul de înregistrare
                </p>
              </div>
            )}
              <StandardInput
              label="Parolă"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength="6"
              autoComplete="new-password"
            />
            
            <StandardInput
              label="Confirmare parolă"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />

            {/* Info about approval process */}
            {!registrationToken && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <i className="fas fa-info-circle text-blue-400"></i>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-blue-700">
                      <strong>Notă:</strong> Contul de editor necesită aprobare din partea administratorului. 
                      Vei primi un email când contul va fi aprobat.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <StandardButton 
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
            >
              {loading ? 'Se înregistrează...' : 'Înregistrare'}
            </StandardButton>
          </StandardForm>
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default RegisterPage;
