import React, { useState } from 'react';
import StandardButton from '../common/StandardButton';
import FormInput from '../form/FormInput';
import AutoResizeTextarea from '../form/AutoResizeTextarea';
import apiAdapter from '../../services/apiAdapter';

const ProductionCreateModal = ({ 
  isOpen = false, 
  onClose = () => {}, 
  onProductionCreated = () => {},
  initialData = {}
}) => {
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');

  const [formData, setFormData] = useState({
    title: initialData.title || '',
    subtitle: initialData.subtitle || '',
    description: initialData.description || '',
    year_premiere: initialData.year_premiere || '',
    month_premiere: initialData.month_premiere || '',
    duration: initialData.duration || '',
    genre: initialData.genre || '',
    director: initialData.director || '',
    institution_name: initialData.institution_name || '',
    venue: initialData.venue || '',
    cast_text: initialData.cast_text || '',
    technical_crew: initialData.technical_crew || '',
    awards: initialData.awards || '',
    reviews_press: initialData.reviews_press || '',
    image_url: initialData.image_url || '',
    video_url: initialData.video_url || '',
    website_url: initialData.website_url || '',
    facebook_url: initialData.facebook_url || '',
    instagram_url: initialData.instagram_url || '',
    youtube_url: initialData.youtube_url || ''
  });  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title?.trim()) {
      setMessage({ type: 'error', text: 'Titlul este obligatoriu!' });
      return;
    }

    setIsSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await apiAdapter.post('/productions', formData);
      
      if (response.success) {
        setMessage({ type: 'success', text: 'Spectacolul a fost creat cu succes!' });
        if (onProductionCreated) {
          onProductionCreated(response.data);
        }
        
        // Close after a brief delay to show success message
        setTimeout(() => {
          handleClose();
        }, 1000);
      } else {
        setMessage({ type: 'error', text: response.error || 'Eroare la crearea spectacolului' });
      }
    } catch (error) {
      console.error('Error creating production:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.error || error.message || 'Eroare la crearea spectacolului' 
      });    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      subtitle: '',
      description: '',
      year_premiere: '',
      month_premiere: '',
      duration: '',
      genre: '',
      director: '',
      institution_name: '',
      venue: '',
      cast_text: '',
      technical_crew: '',
      awards: '',
      reviews_press: '',
      image_url: '',
      video_url: '',
      website_url: '',
      facebook_url: '',
      instagram_url: '',
      youtube_url: ''
    });
    setMessage({ type: '', text: '' });
    onClose();
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <i className="fas fa-theater-masks text-indigo-500 mr-2 text-sm"></i>
              Creează un nou spectacol
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              disabled={isSubmitting}
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>

          {/* Error Display */}
          {message.text && (
            <div className="mb-3 p-2 rounded-md bg-red-50 border border-red-200">
              <div className="flex">
                <i className="fas fa-exclamation-circle text-red-400 mr-2 mt-0.5 text-xs"></i>
                <div className="text-xs text-red-700">{message.text}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Tabs Navigation */}
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('basic')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'basic'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-info-circle mr-1 text-xs"></i>
                  Informații de bază
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'details'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-list-ul mr-1 text-xs"></i>
                  Detalii spectacol
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('cast')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'cast'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-users mr-1 text-xs"></i>
                  Echipa
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('links')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'links'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-link mr-1 text-xs"></i>
                  Linkuri & Media
                </button>
              </nav>
            </div>            {/* Tab Content */}
            <div className="pt-3">
              {/* Basic Information Tab */}
              {activeTab === 'basic' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Titlul spectacolului"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      placeholder="ex. Hamlet"
                      required
                    />
                    <FormInput
                      label="Subtitlu"
                      name="subtitle"
                      value={formData.subtitle}
                      onChange={handleInputChange}
                      placeholder="ex. Tragedia Prințului din Danemarca"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Anul premierei"
                      name="year_premiere"
                      type="number"
                      value={formData.year_premiere}
                      onChange={handleInputChange}
                      placeholder="ex. 2024"
                    />
                    <FormInput
                      label="Luna premierei"
                      name="month_premiere"
                      type="number"
                      min="1"
                      max="12"
                      value={formData.month_premiere}
                      onChange={handleInputChange}
                      placeholder="ex. 10"
                    />
                    <FormInput
                      label="Durata (minute)"
                      name="duration"
                      type="number"
                      value={formData.duration}
                      onChange={handleInputChange}
                      placeholder="ex. 120"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Genul"
                      name="genre"
                      value={formData.genre}
                      onChange={handleInputChange}
                      placeholder="ex. Dramă, Comedie, Tragedie"
                    />
                    <FormInput
                      label="Regia"
                      name="director"
                      value={formData.director}
                      onChange={handleInputChange}
                      placeholder="Numele regizorului"
                    />
                  </div>

                  <AutoResizeTextarea
                    label="Descriere"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Descrierea spectacolului, intriga, mesajul artistic..."
                    rows={4}
                  />
                </div>
              )}

              {/* Details Tab */}
              {activeTab === 'details' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Instituția"
                      name="institution_name"
                      value={formData.institution_name}
                      onChange={handleInputChange}
                      placeholder="ex. Teatrul Național București"
                    />
                    <FormInput
                      label="Sala/Locația"
                      name="venue"
                      value={formData.venue}
                      onChange={handleInputChange}
                      placeholder="ex. Sala Mare"
                    />
                  </div>

                  <AutoResizeTextarea
                    label="Premii și recunoașteri"
                    name="awards"
                    value={formData.awards}
                    onChange={handleInputChange}
                    placeholder="Premiile și recunoașterile primite..."
                    rows={3}
                  />

                  <AutoResizeTextarea
                    label="Recenzii din presă"
                    name="reviews_press"
                    value={formData.reviews_press}
                    onChange={handleInputChange}
                    placeholder="Recenzii din presă, critici teatrale..."
                    rows={3}
                  />
                </div>
              )}

              {/* Cast & Crew Tab */}
              {activeTab === 'cast' && (
                <div className="space-y-3">
                  <AutoResizeTextarea
                    label="Distribuția"
                    name="cast_text"
                    value={formData.cast_text}
                    onChange={handleInputChange}
                    placeholder="Lista actorilor și rolurile lor..."
                    rows={5}
                  />

                  <AutoResizeTextarea
                    label="Echipa tehnică"
                    name="technical_crew"
                    value={formData.technical_crew}
                    onChange={handleInputChange}
                    placeholder="Echipa tehnică: scenografia, costumele, muzica, lumina..."
                    rows={4}
                  />
                </div>
              )}

              {/* Links & Media Tab */}
              {activeTab === 'links' && (
                <div className="space-y-3">
                  <FormInput
                    label="URL imagine"
                    name="image_url"
                    value={formData.image_url}
                    onChange={handleInputChange}
                    placeholder="Link către afișul spectacolului"
                  />

                  <FormInput
                    label="URL video"
                    name="video_url"
                    value={formData.video_url}
                    onChange={handleInputChange}
                    placeholder="Link către trailer sau înregistrare"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Website"
                      name="website_url"
                      value={formData.website_url}
                      onChange={handleInputChange}
                      placeholder="https://www.teatrul.ro/spectacol"
                    />
                    <FormInput
                      label="Facebook"
                      name="facebook_url"
                      value={formData.facebook_url}
                      onChange={handleInputChange}
                      placeholder="https://facebook.com/..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Instagram"
                      name="instagram_url"
                      value={formData.instagram_url}
                      onChange={handleInputChange}
                      placeholder="https://instagram.com/..."
                    />
                    <FormInput
                      label="YouTube"
                      name="youtube_url"
                      value={formData.youtube_url}
                      onChange={handleInputChange}
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer with buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
              <StandardButton
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                variant="secondary"
                size="sm"
              >
                Anulează
              </StandardButton>
              <StandardButton
                type="submit"
                disabled={isSubmitting}
                variant="primary"
                size="sm"
                icon={isSubmitting ? "fas fa-spinner fa-spin" : "fas fa-plus"}
              >
                {isSubmitting ? 'Se creează...' : 'Creează Spectacol'}
              </StandardButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProductionCreateModal;
