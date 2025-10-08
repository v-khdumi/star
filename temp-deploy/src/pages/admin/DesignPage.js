import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardAlert } from '../../components/common';
import homepageService from '../../services/homepageService';
import settingsService from '../../services/settingsService';

const DesignPage = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [headerTitle, setHeaderTitle] = useState('');
  const [headerSubtitle, setHeaderSubtitle] = useState('');
  const [useSeparatePages, setUseSeparatePages] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);  const loadSettings = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading admin settings...');
      
      let data;
      try {
        data = await homepageService.getAdminSettings();
        console.log('✅ Loaded admin settings:', data);
      } catch (adminError) {
        console.log('❌ Admin settings failed, trying public settings:', adminError.message);
        // Fallback to public settings
        data = await homepageService.getSettings();
        console.log('✅ Loaded public settings as fallback:', data);
      }
      
      setSettings(data);
      
      // Populate form fields
      setHeaderTitle(data.header_title || 'Repertoriul Digital');
      setHeaderSubtitle(data.header_subtitle || 'Spectacole teatrale și muzicale');
      setUseSeparatePages(data.use_separate_pages || false);
      console.log('🎯 Set useSeparatePages to:', data.use_separate_pages || false);
    } catch (error) {
      console.error('❌ Error loading homepage settings:', error);
      // Set default settings if loading fails - use actual current images
      const defaultSettings = {
        id: 1,
        hero_background_image: '/assets/images/production.png', // Default hero background
        logo_url: '/assets/images/logo_inp_directia_patrimoniului_digital.jpg', // Current header logo
        header_title: 'Repertoriul Digital',
        header_subtitle: 'Spectacole teatrale și muzicale',
        use_separate_pages: false
      };
      setSettings(defaultSettings);
      setHeaderTitle(defaultSettings.header_title);
      setHeaderSubtitle(defaultSettings.header_subtitle);
      setUseSeparatePages(defaultSettings.use_separate_pages);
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
  };  const handleSeparatePagesToggle = async () => {
    try {
      setSaving(true);
      setMessage(null);
      
      const newValue = !useSeparatePages;
      console.log('🔄 Toggle clicked - current value:', useSeparatePages, 'new value:', newValue);
      
      const updatedSettings = {
        ...settings,
        use_separate_pages: newValue
      };
      
      console.log('💾 Updating settings:', updatedSettings);
      
      let result;
      try {
        result = await homepageService.updateSettings(updatedSettings);
        console.log('✅ Admin update result:', result);
      } catch (updateError) {
        console.error('❌ Admin update failed:', updateError.message);
        
        // Try direct API call as fallback
        try {
          const response = await fetch('/api/admin/homepage/settings', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(updatedSettings)
          });
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const data = await response.json();
          if (data.success) {
            result = data.data;
            console.log('✅ Direct API update result:', result);
          } else {
            throw new Error(data.error || 'Update failed');
          }
        } catch (directError) {
          console.error('❌ Direct API update also failed:', directError.message);
          throw directError;
        }
      }
      
      setSettings(result);
      setUseSeparatePages(newValue);
      
      setMessage({ 
        type: 'success', 
        text: `Modul de editare a fost schimbat la: ${newValue ? 'Pagini separate' : 'Modal-uri'}!` 
      });

      // Invalidate cache
      settingsService.invalidateCache();
      
    } catch (error) {
      console.error('❌ Error updating separate pages setting:', error);
      setMessage({ type: 'error', text: 'Eroare la actualizarea setării pentru pagini separate' });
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
          <h1 className="text-2xl font-bold text-gray-900">Design & Interfață</h1>
        </div>

        {/* Message display */}
        {message && (
          <StandardAlert 
            type={message.type} 
            message={message.text}
            onClose={clearMessage}
          />
        )}

        {/* Admin Interface Settings - NEW SECTION */}
        <StandardCard title="Setări interfață admin" className="mb-6">
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center">
                <i className="fas fa-info-circle text-blue-600 mr-2"></i>
                <p className="text-sm text-blue-800">
                  Alegeți modul în care doriți să adăugați/editați entitățile (persoane, spectacole, instituții, lucrări).
                </p>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Mod de editare entități
                </h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p className="flex items-center">
                    <i className={`fas ${useSeparatePages ? 'fa-external-link-alt' : 'fa-window-maximize'} mr-2 ${useSeparatePages ? 'text-green-600' : 'text-blue-600'}`}></i>
                    <span className="font-medium">Mod actual:</span>
                    <span className="ml-1 font-semibold">
                      {useSeparatePages ? 'Pagini separate' : 'Modal-uri'}
                    </span>
                  </p>
                  <div className="text-xs space-y-1 mt-2">
                    <p><span className="font-medium">Modal-uri:</span> Interfață compactă în ferestre overlay</p>
                    <p><span className="font-medium">Pagini separate:</span> Interfață completă cu acces la toate câmpurile și funcționalități</p>
                  </div>
                </div>
              </div>
              
              <div className="ml-6">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSeparatePages}
                    onChange={handleSeparatePagesToggle}
                    disabled={saving}
                    className="sr-only"
                  />
                  <div className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    useSeparatePages ? 'bg-primary-600' : 'bg-gray-200'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      useSeparatePages ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className="ml-3 text-sm font-medium text-gray-700">
                    {useSeparatePages ? 'Pagini separate' : 'Modal-uri'}
                  </span>
                </label>
              </div>
            </div>

            {saving && (
              <div className="flex items-center justify-center py-2">
                <i className="fas fa-spinner fa-spin text-primary-600 mr-2"></i>
                <span className="text-sm text-gray-600">Se salvează...</span>
              </div>
            )}
          </div>
        </StandardCard>

        {/* Hero Background Image */}
        <StandardCard title="Imagine de fundal" className="mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imaginea de fundal actuală
              </label>
              {settings?.hero_background_image && (
                <div className="relative">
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
              />
              <p className="text-sm text-gray-500 mt-1">
                Formate acceptate: JPG, PNG, WEBP. Dimensiune recomandată: 1920x1080px
              </p>
            </div>
          </div>
        </StandardCard>

        {/* Logo */}
        <StandardCard title="Logo aplicație" className="mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Logo actual
              </label>
              {settings?.logo_url && (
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
              />
              <p className="text-sm text-gray-500 mt-1">
                Formate acceptate: JPG, PNG, SVG. Dimensiune recomandată: 200x60px
              </p>
            </div>
          </div>
        </StandardCard>        {/* Profile Modal Settings */}
        <StandardCard title="Configurare Modal-uri" className="mb-6">
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center">
                <i className="fas fa-info-circle text-blue-600 mr-2"></i>
                <p className="text-sm text-blue-800">
                  Configurează modul în care utilizatorii pot vizualiza detaliile persoanelor, lucrărilor, spectacolelor și instituțiilor.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-gray-800 mb-1">
                  Mod vizualizare detalii
                </h4>
                <p className="text-xs text-gray-600">
                  Alege cum se deschid detaliile când utilizatorii fac clic pe persoane, lucrări, spectacole sau instituții
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <label className="text-sm text-gray-700">
                    {useSeparatePages ? 'Pagini separate' : 'Modal-uri'}
                  </label>
                  <button
                    type="button"
                    onClick={handleSeparatePagesToggle}
                    disabled={saving}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                      useSeparatePages ? 'bg-primary-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        useSeparatePages ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex">
                <i className="fas fa-lightbulb text-yellow-600 mr-2 mt-0.5"></i>
                <div className="text-xs text-yellow-800">
                  <p className="font-medium mb-1">Diferența între moduri:</p>
                  <ul className="space-y-1 list-disc list-inside ml-2">
                    <li><strong>Modal-uri:</strong> Informațiile se deschid într-o fereastră pop-up peste pagina curentă</li>
                    <li><strong>Pagini separate:</strong> Utilizatorii sunt redirecționați către o pagină dedicată cu URL propriu</li>
                  </ul>
                </div>
              </div>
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

export default DesignPage;
