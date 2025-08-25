import React, { useState } from 'react';
import { StandardForm, StandardInput, StandardButton, StandardAlert } from '../common';
import { useAuth } from '../../context/AuthContext';
import apiAdapter from '../../services/apiAdapter';

const ChangePasswordModal = ({ isOpen, onClose, onPasswordChanged, isRequired = false }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate form
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      setError('Toate câmpurile sunt obligatorii');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('Parola nouă și confirmarea nu coincid');
      return;
    }

    if (formData.newPassword.length < 6) {
      setError('Parola nouă trebuie să aibă minimum 6 caractere');
      return;
    }

    if (formData.currentPassword === formData.newPassword) {
      setError('Parola nouă trebuie să fie diferită de cea curentă');
      return;
    }

    setLoading(true);
    
    try {
      const response = await apiAdapter.changePassword(
        formData.currentPassword, 
        formData.newPassword
      );
        if (response.success) {
        setSuccess('Parola a fost schimbată cu succes!');
        setFormData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        
        // If there's a callback for password changed, call it
        if (onPasswordChanged) {
          setTimeout(() => {
            onPasswordChanged();
          }, 2000);
        } else {
          // Close modal after 2 seconds
          setTimeout(() => {
            onClose();
          }, 2000);
        }
      } else {
        setError(response.error || 'Eroare la schimbarea parolei');
      }
    } catch (err) {
      console.error('Change password error:', err);
      if (err.response?.status === 401) {
        setError('Parola curentă este incorectă');
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('Eroare la schimbarea parolei. Încercați din nou.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[95vh] overflow-y-auto">        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              <i className="fas fa-key text-primary-600 mr-2"></i>
              {isRequired ? 'Schimbare parolă obligatorie' : 'Schimbă parola'}
            </h2>
            {!isRequired && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                type="button"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            )}
          </div>

          {/* Warning for required password change */}
          {isRequired && (
            <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-md">
              <div className="flex">
                <i className="fas fa-exclamation-triangle text-orange-500 mr-2 mt-0.5"></i>
                <div>
                  <p className="text-sm text-orange-700 font-medium">
                    Schimbarea parolei este obligatorie
                  </p>
                  <p className="text-sm text-orange-600 mt-1">
                    Aveți o parolă temporară și trebuie să o schimbați pentru a continua.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* User info */}
          <div className="mb-4 p-3 bg-gray-50 rounded-md">
            <p className="text-sm text-gray-600">
              <i className="fas fa-user mr-2"></i>
              Utilizator: <span className="font-medium">{user?.email}</span>
            </p>
            <p className="text-sm text-gray-600 mt-1">
              <i className="fas fa-shield-alt mr-2"></i>
              Rol: <span className="font-medium capitalize">{user?.role}</span>
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <StandardAlert 
              type="error" 
              message={error} 
              onClose={() => setError('')} 
              className="mb-4"
            />
          )}
          {success && (
            <StandardAlert 
              type="success" 
              message={success} 
              className="mb-4"
            />
          )}

          {/* Form */}
          <StandardForm onSubmit={handleSubmit}>
            <div className="space-y-4">
              <StandardInput
                label="Parola curentă"
                type="password"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleChange}
                placeholder="Introdu parola curentă"
                required
                icon="fas fa-lock"
              />

              <StandardInput
                label="Parola nouă"
                type="password"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="Introdu parola nouă (min. 6 caractere)"
                required
                icon="fas fa-key"
                minLength={6}
              />

              <StandardInput
                label="Confirmă parola nouă"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirmă parola nouă"
                required
                icon="fas fa-check-circle"
              />

              {/* Password strength indicator */}
              {formData.newPassword && (
                <div className="text-xs text-gray-600">
                  <div className="flex items-center space-x-2">
                    <i className={`fas fa-check ${formData.newPassword.length >= 6 ? 'text-green-500' : 'text-gray-400'}`}></i>
                    <span>Minimum 6 caractere</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <i className={`fas fa-check ${formData.newPassword !== formData.currentPassword ? 'text-green-500' : 'text-gray-400'}`}></i>
                    <span>Diferită de parola curentă</span>
                  </div>
                  {formData.confirmPassword && (
                    <div className="flex items-center space-x-2">
                      <i className={`fas fa-check ${formData.newPassword === formData.confirmPassword ? 'text-green-500' : 'text-red-500'}`}></i>
                      <span>Confirmarea coincide</span>
                    </div>
                  )}
                </div>
              )}
            </div>            <div className="flex space-x-3 mt-6">
              <StandardButton
                type="submit"
                variant="primary"
                loading={loading}
                className="flex-1"
              >
                <i className="fas fa-save mr-2"></i>
                Schimbă parola
              </StandardButton>
              {!isRequired && (
                <StandardButton
                  type="button"
                  variant="ghost"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1"
                >
                  <i className="fas fa-times mr-2"></i>
                  Anulează
                </StandardButton>
              )}
            </div>
          </StandardForm>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
