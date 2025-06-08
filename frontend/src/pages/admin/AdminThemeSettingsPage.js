import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  StandardPageLayout,
  StandardCard,
  StandardButton,
  StandardAlert,
  StandardInput
} from '../../components/common';

const AdminThemeSettingsPage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [settings, setSettings] = useState({
    primaryColor: '#8B5CF6',
    secondaryColor: '#10B981',
    backgroundColor: '#F7F8FA',
    fontFamily: 'Inter',
    logoUrl: '',
    faviconUrl: '',
    siteName: 'STAR - Sistem de Teatru și Arte Românești',
    siteDescription: 'Baza de date a spectacolelor românești',
    enableDarkMode: false,
    enableAnimations: true,
    compactMode: false
  });

  useEffect(() => {
    fetchThemeSettings();
  }, []);

  const fetchThemeSettings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/theme-settings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({ ...prev, ...data }));
      }
    } catch (err) {
      console.log('Theme settings not available, using defaults');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/theme-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      
      if (!response.ok) {
        throw new Error('Failed to save theme settings');
      }
      
      setSuccess('Setările de temă au fost salvate cu succes');
      // Apply changes to current page
      applyThemeChanges();
    } catch (err) {
      setError('Eroare la salvarea setărilor: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyThemeChanges = () => {
    // Apply theme changes to the document
    const root = document.documentElement;
    root.style.setProperty('--color-primary', settings.primaryColor);
    root.style.setProperty('--color-secondary', settings.secondaryColor);
    root.style.setProperty('--color-background', settings.backgroundColor);
    root.style.setProperty('--font-family', settings.fontFamily);
    
    // Update site title if changed
    if (settings.siteName) {
      document.title = settings.siteName;
    }
  };

  const handleReset = () => {
    if (window.confirm('Sigur vrei să resetezi toate setările la valorile implicite?')) {
      setSettings({
        primaryColor: '#8B5CF6',
        secondaryColor: '#10B981',
        backgroundColor: '#F7F8FA',
        fontFamily: 'Inter',
        logoUrl: '',
        faviconUrl: '',
        siteName: 'STAR - Sistem de Teatru și Arte Românești',
        siteDescription: 'Baza de date a spectacolelor românești',
        enableDarkMode: false,
        enableAnimations: true,
        compactMode: false
      });
      setSuccess('Setările au fost resetate la valorile implicite');
    }
  };

  const handleInputChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Admin', to: '/admin' },
    { label: 'Setări temă' },
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Setări temă și personalizare"
      subtitle="Configurează aspectul și stilul aplicației"
      icon="fas fa-palette"
      breadcrumbs={breadcrumbs}
      headerActions={
        <div className="flex gap-2">
          <StandardButton
            onClick={handleReset}
            variant="outline"
            icon="fas fa-undo"
          >
            Resetează
          </StandardButton>
          <StandardButton
            onClick={handleSubmit}
            variant="primary"
            icon="fas fa-save"
            loading={loading}
          >
            Salvează
          </StandardButton>
        </div>
      }
    >
      <div className="max-w-4xl mx-auto">
        {/* Success/Error Messages */}
        {success && (
          <StandardAlert
            variant="success"
            message={success}
            onDismiss={() => setSuccess('')}
            className="mb-4"
          />
        )}
        {error && (
          <StandardAlert
            variant="error"
            message={error}
            onDismiss={() => setError('')}
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Site Identity */}
          <StandardCard>
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-id-card mr-2 text-primary-500"></i>
                Identitate site
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Configurează numele și descrierea site-ului
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <StandardInput
                label="Nume site"
                value={settings.siteName}
                onChange={(e) => handleInputChange('siteName', e.target.value)}
                placeholder="STAR - Sistem de Teatru și Arte Românești"
              />
              
              <StandardInput
                label="URL logo"
                value={settings.logoUrl}
                onChange={(e) => handleInputChange('logoUrl', e.target.value)}
                placeholder="https://example.com/logo.png"
              />

              <div className="md:col-span-2">
                <StandardInput
                  label="Descriere site"
                  type="textarea"
                  rows={3}
                  value={settings.siteDescription}
                  onChange={(e) => handleInputChange('siteDescription', e.target.value)}
                  placeholder="Descrierea site-ului..."
                />
              </div>
            </div>
          </StandardCard>

          {/* Color Theme */}
          <StandardCard>
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-paint-brush mr-2 text-primary-500"></i>
                Scheme de culori
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Personalizează culorile principale ale aplicației
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Culoare primară
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={settings.primaryColor}
                    onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                    className="w-12 h-10 border border-gray-300 rounded-md cursor-pointer"
                  />
                  <StandardInput
                    value={settings.primaryColor}
                    onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                    placeholder="#8B5CF6"
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Culoare secundară
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={settings.secondaryColor}
                    onChange={(e) => handleInputChange('secondaryColor', e.target.value)}
                    className="w-12 h-10 border border-gray-300 rounded-md cursor-pointer"
                  />
                  <StandardInput
                    value={settings.secondaryColor}
                    onChange={(e) => handleInputChange('secondaryColor', e.target.value)}
                    placeholder="#10B981"
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Culoare fundal
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={settings.backgroundColor}
                    onChange={(e) => handleInputChange('backgroundColor', e.target.value)}
                    className="w-12 h-10 border border-gray-300 rounded-md cursor-pointer"
                  />
                  <StandardInput
                    value={settings.backgroundColor}
                    onChange={(e) => handleInputChange('backgroundColor', e.target.value)}
                    placeholder="#F7F8FA"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </StandardCard>

          {/* Typography */}
          <StandardCard>
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-font mr-2 text-primary-500"></i>
                Tipografie
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Configurează fonturile utilizate în aplicație
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Familie de fonturi
                </label>
                <select
                  value={settings.fontFamily}
                  onChange={(e) => handleInputChange('fontFamily', e.target.value)}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="Inter">Inter</option>
                  <option value="Roboto">Roboto</option>
                  <option value="Open Sans">Open Sans</option>
                  <option value="Lato">Lato</option>
                  <option value="Source Sans Pro">Source Sans Pro</option>
                </select>
              </div>
            </div>
          </StandardCard>

          {/* Preferences */}
          <StandardCard>
            <div className="border-b border-gray-200 pb-4 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <i className="fas fa-cog mr-2 text-primary-500"></i>
                Preferințe interfață
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Configurează comportamentul aplicației
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Mod întunecat
                  </label>
                  <p className="text-xs text-gray-500">
                    Activează tema întunecată pentru interfață
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableDarkMode}
                  onChange={(e) => handleInputChange('enableDarkMode', e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Animații
                  </label>
                  <p className="text-xs text-gray-500">
                    Activează animațiile și tranzițiile
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableAnimations}
                  onChange={(e) => handleInputChange('enableAnimations', e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Mod compact
                  </label>
                  <p className="text-xs text-gray-500">
                    Reduce spațierea pentru o interfață mai densă
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactMode}
                  onChange={(e) => handleInputChange('compactMode', e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
              </div>
            </div>
          </StandardCard>
        </form>
      </div>
    </StandardPageLayout>
  );
};

export default AdminThemeSettingsPage;