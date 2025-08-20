import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardAlert } from '../../components/common';
import homepageService from '../../services/homepageService';

const HomepageManagement = () => {  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [headerTitle, setHeaderTitle] = useState('');
  const [headerSubtitle, setHeaderSubtitle] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await homepageService.getAdminSettings();
      setSettings(data);
      
      // Populate header form fields
      setHeaderTitle(data.header_title || 'Repertoriul Digital');
      setHeaderSubtitle(data.header_subtitle || 'Spectacole teatrale și muzicale');
    } catch (error) {
      console.error('❌ Error loading homepage settings:', error);
      // Set default settings if loading fails - use actual current images
      const defaultSettings = {
        id: 1,
        hero_background_image: '/assets/images/production.png', // Default hero background
        logo_url: '/assets/images/logo_inp_directia_patrimoniului_digital.jpg', // Current header logo
        header_title: 'Repertoriul Digital',
        header_subtitle: 'Spectacole teatrale și muzicale'
      };
      setSettings(defaultSettings);
      setHeaderTitle(defaultSettings.header_title);
      setHeaderSubtitle(defaultSettings.header_subtitle);
      setMessage({ type: 'error', text: 'Eroare la încărcarea setărilor. Se folosesc valorile implicite.' });
    } finally {
      setLoading(false);
    }
  };
  const handleFileUpload = async (file, type) => {
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      setUploading(true);
      setMessage(null);
      
      // Upload file to server
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      const result = await response.json();
      
      // Update settings with new image URL
      const updatedSettings = {
        ...settings,
        [type === 'hero' ? 'hero_background_image' : 'logo_url']: result.imageUrl
      };
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setMessage({ type: 'success', text: `${type === 'hero' ? 'Imaginea hero' : 'Logo-ul'} a fost actualizat cu succes!` });
      
    } catch (error) {
      console.error('❌ Error uploading file:', error);
      setMessage({ type: 'error', text: 'Eroare la încărcarea fișierului' });
    } finally {
      setUploading(false);
    }
  };
  const handleHeroImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileUpload(file, 'hero');
    }
  };
  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileUpload(file, 'logo');
    }
  };

  const handleDeleteImage = async (type) => {
    try {
      setUploading(true);
      setMessage(null);
      
      const defaultImage = type === 'hero' 
        ? '/assets/images/production.png' 
        : '/assets/images/logo_inp_directia_patrimoniului_digital.jpg';
      
      // Reset to default image
      const updatedSettings = {
        ...settings,
        [type === 'hero' ? 'hero_background_image' : 'logo_url']: defaultImage
      };
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setMessage({ 
        type: 'success', 
        text: `${type === 'hero' ? 'Imaginea hero' : 'Logo-ul'} a fost resetat la valoarea implicită!` 
      });
      
    } catch (error) {
      console.error('❌ Error deleting image:', error);
      setMessage({ type: 'error', text: 'Eroare la ștergerea imaginii' });
    } finally {
      setUploading(false);
    }
  };
  const clearMessage = () => {
    setMessage(null);
  };

  const handleHeaderTitleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);
      
      const updatedSettings = {
        ...settings,
        header_title: headerTitle,
        header_subtitle: headerSubtitle
      };
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setMessage({ type: 'success', text: 'Titlul header-ului a fost actualizat cu succes!' });
      
    } catch (error) {
      console.error('❌ Error updating header title:', error);
      setMessage({ type: 'error', text: 'Eroare la actualizarea titlului header-ului' });
    } finally {
      setSaving(false);
    }
  };
  const handleHeaderTitleReset = async () => {
    try {
      setSaving(true);
      setMessage(null);
      
      const defaultTitle = 'Repertoriul Digital';
      const defaultSubtitle = 'Spectacole teatrale și muzicale';
      
      const updatedSettings = {
        ...settings,
        header_title: defaultTitle,
        header_subtitle: defaultSubtitle
      };
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setHeaderTitle(defaultTitle);
      setHeaderSubtitle(defaultSubtitle);
      setMessage({ type: 'success', text: 'Titlul header-ului a fost resetat la valorile implicite!' });
      
    } catch (error) {
      console.error('❌ Error resetting header title:', error);
      setMessage({ type: 'error', text: 'Eroare la resetarea titlului header-ului' });
    } finally {
      setSaving(false);
    }
  };

  const handleHeaderTitleHide = async () => {
    try {
      setSaving(true);
      setMessage(null);
      
      // Set both title and subtitle to empty strings to hide them completely
      const updatedSettings = {
        ...settings,
        header_title: '',
        header_subtitle: ''
      };
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setHeaderTitle('');
      setHeaderSubtitle('');
      setMessage({ type: 'success', text: 'Titlul și subtitlul au fost ascunse din header!' });
      
    } catch (error) {
      console.error('❌ Error hiding header title:', error);
      setMessage({ type: 'error', text: 'Eroare la ascunderea titlului header-ului' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-32 bg-gray-200 rounded mb-4"></div>
            <div className="h-10 bg-gray-200 rounded w-1/3"></div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Gestionare Homepage</h1>
        </div>        {/* Message display */}
        {message && (
          <StandardAlert 
            type={message.type} 
            message={message.text}
            onClose={clearMessage}
          />
        )}

        {/* Hero Background Image */}
        <StandardCard title="Imagine de fundal" className="mb-6">
          <div className="space-y-4">            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imaginea de fundal actuală
              </label>              {settings?.hero_background_image && (                <div className="relative">
                  <div 
                    className="w-full h-48 rounded-lg bg-cover bg-center border border-gray-300 relative"
                    style={{ backgroundImage: `url("${settings.hero_background_image}")` }}
                  >
                    {/* Gradient overlay ca pe homepage */}
                    <div className="absolute inset-0 bg-gradient-to-br from-sky-50/30 via-sky-100/30 to-cyan-200/30 rounded-lg"></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent rounded-lg"></div>
                    <div className="absolute bottom-2 left-2 text-white text-sm bg-black/50 px-2 py-1 rounded">
                      Preview imagine hero
                    </div>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-gray-600">{settings.hero_background_image}</span>
                    <button
                      onClick={() => handleDeleteImage('hero')}
                      disabled={uploading}
                      className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 disabled:opacity-50"
                    >
                      <i className="fas fa-trash mr-1"></i>
                      Resetează la implicit
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Încarcă imagine nouă
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleHeroImageChange}
                disabled={uploading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
              />              <p className="text-sm text-gray-500 mt-1">
                Formate acceptate: JPG, PNG, WEBP. Dimensiune recomandată: 1920x1080px
              </p>
            </div>
          </div>
        </StandardCard>        {/* Logo */}
        <StandardCard title="Logo aplicație" className="mb-6">
          <div className="space-y-4">            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Logo actual
              </label>              {settings?.logo_url && (
                <div className="space-y-3">
                  <div className="flex items-center space-x-4">
                    <img 
                      src={settings.logo_url} 
                      alt="Logo" 
                      className="h-16 w-auto object-contain border border-gray-300 rounded p-2"
                    />
                    <div className="flex-1">
                      <span className="text-sm text-gray-600">{settings.logo_url}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteImage('logo')}
                    disabled={uploading}
                    className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 disabled:opacity-50"
                  >
                    <i className="fas fa-trash mr-1"></i>
                    Resetează la logo-ul implicit
                  </button>
                </div>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Încarcă logo nou
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                disabled={uploading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
              />              <p className="text-sm text-gray-500 mt-1">
                Formate acceptate: JPG, PNG, SVG. Dimensiune recomandată: 200x60px
              </p>
            </div>
          </div>
        </StandardCard>

        {/* Header Title Management */}
        <StandardCard title="Titlu Header" className="mb-6">
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center">
                <i className="fas fa-info-circle text-blue-600 mr-2"></i>
                <p className="text-sm text-blue-800">
                  Aceste setări modifică titlul și subtitlul care apar în header-ul aplicației.
                </p>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Titlu principal
                </label>
                <input
                  type="text"
                  value={headerTitle}
                  onChange={(e) => setHeaderTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Repertoriul Digital"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subtitlu
                </label>
                <input
                  type="text"
                  value={headerSubtitle}
                  onChange={(e) => setHeaderSubtitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Spectacole teatrale și muzicale"
                />
              </div>
            </div>
              {/* Preview */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Previzualizare
              </label>
              <div className="bg-white border border-gray-300 rounded-lg p-4">                
                <div className="flex items-center space-x-3">                  
                  <div>
                    {headerTitle && (
                      <h1 className="text-lg font-bold text-gray-800 leading-tight">
                        {headerTitle}
                      </h1>
                    )}
                    {headerSubtitle && (
                      <p className="text-xs text-gray-500 leading-none">
                        {headerSubtitle}
                      </p>
                    )}
                    {!headerTitle && !headerSubtitle && (
                      <p className="text-sm text-gray-400 italic">
                        Titlul și subtitlul sunt ascunse
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
              {/* Action buttons */}
            <div className="flex space-x-3">
              <button
                onClick={handleHeaderTitleSave}
                disabled={saving}
                className="bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Se salvează...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save mr-2"></i>
                    Salvează modificările
                  </>
                )}
              </button>
              
              <button
                onClick={handleHeaderTitleReset}
                disabled={saving}
                className="bg-gray-500 text-white px-4 py-2 rounded text-sm hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="fas fa-undo mr-2"></i>
                Resetează la implicit
              </button>

              <button
                onClick={handleHeaderTitleHide}
                disabled={saving}
                className="bg-red-500 text-white px-4 py-2 rounded text-sm hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="fas fa-eye-slash mr-2"></i>
                Ascunde titlul complet
              </button>
            </div>
          </div>
        </StandardCard>

        {uploading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 flex items-center space-x-4">
              <i className="fas fa-spinner fa-spin text-primary-600 text-xl"></i>
              <span className="text-lg">Se încarcă imaginea...</span>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default HomepageManagement;
