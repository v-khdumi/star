import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardAlert } from '../../components/common';
import homepageService from '../../services/homepageService';
import colorService, { DEFAULT_UI_COLORS, UI_CATEGORIES, COLOR_THEMES } from '../../services/colorService';

const DesignPage = () => {
  // Tab state
  const [activeTab, setActiveTab] = useState('general');
  
  // General settings state
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);  const [uploading, setUploading] = useState(false);
  const [headerTitle, setHeaderTitle] = useState('');
  const [headerSubtitle, setHeaderSubtitle] = useState('');
  
  // Color settings state
  const [colors, setColors] = useState(() => colorService.getDefaultColors());
  const [colorsSaving, setColorsSaving] = useState(false);
  const [colorsModified, setColorsModified] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('header');

  useEffect(() => {
    loadSettings();
    loadColors();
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
      // Note: use_separate_pages defaults to true and is managed via useDesignSettings hook
    } catch (error) {
      console.error('❌ Error loading homepage settings:', error);
      // Set default settings if loading fails - use actual current images
      const defaultSettings = {
        id: 1,
        hero_background_image: '/assets/images/production.png', // Default hero background
        logo_url: '/assets/images/logo_inp_directia_patrimoniului_digital.jpg', // Current header logo
        header_title: 'Repertoriul Digital',
        header_subtitle: 'Spectacole teatrale și muzicale',
        use_separate_pages: true  // Default to separate pages
      };      setSettings(defaultSettings);
      setHeaderTitle(defaultSettings.header_title);
      setHeaderSubtitle(defaultSettings.header_subtitle);
      setMessage({ type: 'error', text: 'Eroare la încărcarea setărilor. Se folosesc valorile implicite.' });
    } finally {
      setLoading(false);
    }
  };

  const loadColors = async () => {
    try {
      const loadedColors = await colorService.getColors();
      setColors(loadedColors);
      // Apply colors to DOM on load
      colorService.applyColorsToDOM(loadedColors);
    } catch (error) {
      console.error('❌ Error loading colors:', error);
      // Use default colors if loading fails
      const defaultColors = colorService.getDefaultColors();
      setColors(defaultColors);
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
      
      // Ensure we have base settings to work with
      const baseSettings = settings || {
        id: 1,
        hero_background_image: '/assets/images/production.png',
        logo_url: '/assets/images/logo_inp_directia_patrimoniului_digital.jpg',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true,
        use_separate_pages: false
      };
      
      const updatedSettings = {
        ...baseSettings,
        header_title: headerTitle,
        header_subtitle: headerSubtitle
      };
      
      console.log('💾 Saving header title settings:', updatedSettings);
      
      await homepageService.updateSettings(updatedSettings);
      setSettings(updatedSettings);
      setMessage({ type: 'success', text: 'Titlul header-ului a fost actualizat cu succes!' });
      
    } catch (error) {
      console.error('❌ Error updating header title:', error);
      setMessage({ type: 'error', text: 'Eroare la actualizarea titlului header-ului: ' + (error.message || 'Eroare necunoscută') });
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
      <AdminLayout 
        title="Design & Interfață"
        subtitle="Configurare design și layout pentru aplicație"
      >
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
    <AdminLayout 
      title="Design & Interfață"
      subtitle="Configurare design și layout pentru aplicație"
    >
      <div className="space-y-6">
        {/* Message display */}
        {message && (
          <StandardAlert 
            type={message.type} 
            message={message.text}
            onClose={clearMessage}
          />
        )}

        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('general')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'general'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-cog mr-2"></i>
              Setări generale
            </button>
            <button
              onClick={() => setActiveTab('images')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'images'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-image mr-2"></i>
              Imagini
            </button>
            <button
              onClick={() => setActiveTab('colors')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'colors'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className="fas fa-palette mr-2"></i>
              Culori
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'general' && (
          <>
            {/* Header Title Settings */}
            <StandardCard title="Titlu header" className="mb-6">
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center">
                    <i className="fas fa-info-circle text-blue-600 mr-2"></i>
                    <p className="text-sm text-blue-800">
                      Configurați titlul și subtitlul din header-ul aplicației.
                    </p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Titlu principal
                  </label>
                  <input
                    type="text"
                    value={headerTitle}
                    onChange={(e) => setHeaderTitle(e.target.value)}
                    placeholder="Repertoriul Digital"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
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
                    placeholder="Spectacole teatrale și muzicale"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleHeaderTitleSave}
                    disabled={saving}
                    className="bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-700 disabled:opacity-50"
                  >
                    <i className="fas fa-save mr-2"></i>
                    Salvează
                  </button>
                  <button
                    onClick={handleHeaderTitleReset}
                    disabled={saving}
                    className="bg-gray-500 text-white px-4 py-2 rounded text-sm hover:bg-gray-600 disabled:opacity-50"
                  >
                    <i className="fas fa-undo mr-2"></i>
                    Resetează
                  </button>
                  <button
                    onClick={handleHeaderTitleHide}
                    disabled={saving}
                    className="bg-red-500 text-white px-4 py-2 rounded text-sm hover:bg-red-600 disabled:opacity-50"
                  >
                    <i className="fas fa-eye-slash mr-2"></i>
                    Ascunde
                  </button>
                </div>
              </div>
            </StandardCard>
          </>
        )}

        {activeTab === 'images' && (
          <>
            {/* Hero Background Image */}
            <StandardCard title="Imagine de fundal Hero" className="mb-6">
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
                        <div className="absolute inset-0 bg-gradient-to-br from-sky-50/30 via-sky-100/30 to-cyan-200/30 rounded-lg"></div>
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
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
              </div>
            </StandardCard>

            {/* Logo */}
            <StandardCard title="Logo aplicație" className="mb-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Logo-ul curent
                  </label>
                  {settings?.logo_url && (
                    <div className="relative">
                      <div className="bg-gray-100 p-4 rounded-lg inline-block">
                        <img 
                          src={settings.logo_url} 
                          alt="Logo" 
                          className="max-h-24 object-contain"
                        />
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-sm text-gray-600">{settings.logo_url}</span>
                        <button
                          onClick={() => handleDeleteImage('logo')}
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
                    Încarcă logo nou
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    disabled={uploading}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
              </div>
            </StandardCard>
          </>
        )}

        {activeTab === 'colors' && (
          <ColorSettingsTab 
            colors={colors}
            setColors={setColors}
            colorsSaving={colorsSaving}
            setColorsSaving={setColorsSaving}
            colorsModified={colorsModified}
            setColorsModified={setColorsModified}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            setMessage={setMessage}
          />
        )}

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

// Componenta separată pentru setările de culori
const ColorSettingsTab = ({ 
  colors, 
  setColors, 
  colorsSaving, 
  setColorsSaving, 
  colorsModified, 
  setColorsModified,
  selectedCategory,
  setSelectedCategory,
  setMessage 
}) => {
  
  // Grupează culorile pe categorii
  const getColorsByCategory = (category) => {
    return Object.entries(DEFAULT_UI_COLORS).filter(([, config]) => config.category === category);
  };

  // Handler pentru schimbarea culorii
  const handleColorChange = (colorKey, newValue) => {
    setColors(prev => ({
      ...prev,
      [colorKey]: newValue
    }));
    setColorsModified(true);
    
    // Apply preview immediately
    const cssVar = `--ui-${colorKey.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
    document.documentElement.style.setProperty(cssVar, newValue);
  };

  // Handler pentru aplicarea unei teme predefinite
  const handleThemeSelect = (themeKey) => {
    const newColors = colorService.applyTheme(themeKey);
    setColors(newColors);
    setColorsModified(true);
    
    // Apply preview
    colorService.applyColorsToDOM(newColors);
    
    const theme = COLOR_THEMES[themeKey];
    setMessage({ 
      type: 'info', 
      text: `Tema "${theme.name}" a fost aplicată. Salvează pentru a păstra modificările.` 
    });
  };

  // Handler pentru salvare
  const handleSaveColors = async () => {
    try {
      setColorsSaving(true);
      await colorService.saveColors(colors);
      setColorsModified(false);
      setMessage({ type: 'success', text: 'Culorile au fost salvate cu succes!' });
    } catch (error) {
      console.error('Error saving colors:', error);
      setMessage({ type: 'error', text: 'Eroare la salvarea culorilor' });
    } finally {
      setColorsSaving(false);
    }
  };

  // Handler pentru resetare
  const handleResetColors = async () => {
    try {
      setColorsSaving(true);
      const defaultColors = colorService.getDefaultColors();
      await colorService.saveColors(defaultColors);
      setColors(defaultColors);
      colorService.applyColorsToDOM(defaultColors);
      setColorsModified(false);
      setMessage({ type: 'success', text: 'Culorile au fost resetate la valorile implicite!' });
    } catch (error) {
      console.error('Error resetting colors:', error);
      setMessage({ type: 'error', text: 'Eroare la resetarea culorilor' });
    } finally {
      setColorsSaving(false);
    }
  };

  // Sortează categoriile după ordine
  const sortedCategories = Object.entries(UI_CATEGORIES)
    .sort(([, a], [, b]) => a.order - b.order);

  return (
    <>
      {/* Info Section */}
      <StandardCard className="mb-6">
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-start">
            <i className="fas fa-palette text-purple-600 mr-3 mt-0.5"></i>
            <div>
              <h4 className="text-sm font-medium text-purple-900">Personalizare culori aplicație</h4>
              <p className="text-sm text-purple-700 mt-1">
                Modificați culorile pentru diferite elemente ale aplicației. 
                Fiecare element are o descriere pentru a înțelege unde este utilizat.
                Modificările sunt aplicate în timp real pentru previzualizare.
              </p>
            </div>
          </div>
        </div>
      </StandardCard>

      {/* Quick Themes */}
      <StandardCard title="Teme predefinite" subtitle="Selectați o temă pentru aplicare rapidă" className="mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {Object.entries(COLOR_THEMES).map(([key, theme]) => (
            <button
              key={key}
              onClick={() => handleThemeSelect(key)}
              className="p-3 rounded-lg border-2 border-gray-200 hover:border-primary-400 hover:shadow-md transition-all group text-center"
            >
              <div className="flex items-center justify-center gap-1 mb-2">
                {theme.preview.map((color, idx) => (
                  <div 
                    key={idx}
                    className="w-5 h-5 rounded-full shadow-sm border border-gray-200"
                    style={{ backgroundColor: color }}
                  ></div>
                ))}
              </div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-primary-700 block">
                {theme.name}
              </span>
              <span className="text-[10px] text-gray-500 block mt-0.5">
                {theme.description}
              </span>
            </button>
          ))}
        </div>
      </StandardCard>

      {/* Category Tabs */}
      <StandardCard title="Personalizare culori pe categorii" className="mb-6">
        {/* Category Navigation */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-4">
          {sortedCategories.map(([key, category]) => (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                selectedCategory === key
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <i className={`fas ${category.icon}`}></i>
              {category.label}
            </button>
          ))}
        </div>

        {/* Color Editors for Selected Category */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900 flex items-center gap-2">
            <i className={`fas ${UI_CATEGORIES[selectedCategory]?.icon} text-primary-600`}></i>
            {UI_CATEGORIES[selectedCategory]?.label}
          </h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {getColorsByCategory(selectedCategory).map(([key, config]) => (
              <div 
                key={key}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 pr-3">
                    <label className="block text-sm font-medium text-gray-900 mb-1">
                      {config.label}
                    </label>
                    <p className="text-xs text-gray-500">
                      {config.description}
                    </p>
                  </div>
                  <div className="flex-shrink-0">
                    <div 
                      className="w-10 h-10 rounded-lg shadow-inner border-2 border-gray-200"
                      style={{ backgroundColor: colors[key] || config.value }}
                    ></div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={colors[key] || config.value}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="w-10 h-8 rounded cursor-pointer border border-gray-300"
                  />
                  <input
                    type="text"
                    value={colors[key] || config.value}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="flex-1 px-3 py-1.5 text-sm font-mono border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    placeholder="#FFFFFF"
                  />
                  <button
                    onClick={() => handleColorChange(key, config.value)}
                    title="Resetează la valoarea implicită"
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                  >
                    <i className="fas fa-undo text-xs"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </StandardCard>

      {/* Preview Section */}
      <StandardCard title="Previzualizare în timp real" className="mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Header Preview */}
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-3">Header</h5>
            <div 
              className="rounded-lg p-4 border"
              style={{ 
                backgroundColor: colors.headerBackground,
                borderColor: colors.headerBorder
              }}
            >
              <span style={{ color: colors.headerText }} className="font-medium">
                Titlu Header Preview
              </span>
            </div>
          </div>

          {/* Sidebar Preview */}
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-3">Meniu Lateral</h5>
            <div 
              className="rounded-lg p-3 border space-y-2"
              style={{ backgroundColor: colors.sidebarBackground }}
            >
              <div 
                className="px-3 py-2 rounded"
                style={{ 
                  backgroundColor: colors.sidebarActiveBackground,
                  color: colors.sidebarActiveText 
                }}
              >
                <i className="fas fa-home mr-2"></i> Element Activ
              </div>
              <div 
                className="px-3 py-2 rounded"
                style={{ color: colors.sidebarText }}
              >
                <i className="fas fa-cog mr-2"></i> Element Normal
              </div>
            </div>
          </div>

          {/* Card Preview */}
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-3">Card</h5>
            <div 
              className="rounded-lg border"
              style={{ 
                backgroundColor: colors.cardBackground,
                borderColor: colors.cardBorder,
                boxShadow: `0 4px 6px ${colors.cardShadow}`
              }}
            >
              <div 
                className="px-4 py-3 border-b font-medium"
                style={{ 
                  backgroundColor: colors.cardHeaderBackground,
                  borderColor: colors.cardBorder,
                  color: colors.textPrimary
                }}
              >
                Header Card
              </div>
              <div className="p-4">
                <p style={{ color: colors.textPrimary }}>Text principal</p>
                <p style={{ color: colors.textSecondary }} className="text-sm">Text secundar</p>
              </div>
            </div>
          </div>

          {/* Buttons Preview */}
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-3">Butoane</h5>
            <div className="flex flex-wrap gap-2">
              <button 
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ 
                  backgroundColor: colors.buttonPrimaryBackground,
                  color: colors.buttonPrimaryText 
                }}
              >
                Principal
              </button>
              <button 
                className="px-4 py-2 rounded-lg text-sm font-medium"
                style={{ 
                  backgroundColor: colors.buttonSecondaryBackground,
                  color: colors.buttonSecondaryText 
                }}
              >
                Secundar
              </button>
              <button 
                className="px-4 py-2 rounded-lg text-white text-sm font-medium"
                style={{ backgroundColor: colors.buttonSuccessBackground }}
              >
                Succes
              </button>
              <button 
                className="px-4 py-2 rounded-lg text-white text-sm font-medium"
                style={{ backgroundColor: colors.buttonDangerBackground }}
              >
                Pericol
              </button>
            </div>
          </div>

          {/* Alerts Preview */}
          <div className="lg:col-span-2">
            <h5 className="text-sm font-medium text-gray-700 mb-3">Alerte</h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  backgroundColor: colors.alertSuccessBackground,
                  color: colors.alertSuccessText 
                }}
              >
                <i className="fas fa-check-circle mr-2"></i>
                Succes
              </div>
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  backgroundColor: colors.alertErrorBackground,
                  color: colors.alertErrorText 
                }}
              >
                <i className="fas fa-times-circle mr-2"></i>
                Eroare
              </div>
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  backgroundColor: colors.alertWarningBackground,
                  color: colors.alertWarningText 
                }}
              >
                <i className="fas fa-exclamation-triangle mr-2"></i>
                Avertizare
              </div>
              <div 
                className="p-3 rounded-lg text-sm"
                style={{ 
                  backgroundColor: colors.alertInfoBackground,
                  color: colors.alertInfoText 
                }}
              >
                <i className="fas fa-info-circle mr-2"></i>
                Info
              </div>
            </div>
          </div>

          {/* Footer Preview */}
          <div className="lg:col-span-2">
            <h5 className="text-sm font-medium text-gray-700 mb-3">Footer</h5>
            <div 
              className="rounded-lg p-4"
              style={{ backgroundColor: colors.footerBackground }}
            >
              <span style={{ color: colors.footerText }}>Text footer - </span>
              <span style={{ color: colors.footerLink }} className="underline cursor-pointer">Link în footer</span>
            </div>
          </div>
        </div>
      </StandardCard>

      {/* Action Buttons */}
      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg sticky bottom-0 border border-gray-200 shadow-lg">
        <div className="flex items-center gap-2">
          {colorsModified && (
            <span className="text-sm text-orange-600 flex items-center">
              <i className="fas fa-exclamation-triangle mr-1"></i>
              Aveți modificări nesalvate
            </span>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleResetColors}
            disabled={colorsSaving}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50 transition-colors"
          >
            <i className="fas fa-undo mr-2"></i>
            Resetează la implicit
          </button>
          <button
            onClick={handleSaveColors}
            disabled={colorsSaving || !colorsModified}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            {colorsSaving ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Se salvează...
              </>
            ) : (
              <>
                <i className="fas fa-save mr-2"></i>
                Salvează culorile
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default DesignPage;
