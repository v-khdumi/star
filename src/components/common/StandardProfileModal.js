// Standard ProfileModal Template for consistency
// This serves as a template to ensure all entity ProfileModals follow the same structure

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Modal from '../Modal';
import DynamicFieldsDisplay from '../common/DynamicFieldsDisplay';
import { useDynamicFields } from '../../hooks/useDynamicFields';
import SocialShareButtons from '../common/SocialShareButtons';

const StandardProfileModal = ({ entity, entityType, open, onClose }) => {
  const navigate = useNavigate();
  
  // Standard state variables for all ProfileModals
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [relatedData, setRelatedData] = useState({
    persons: [],
    productions: [],
    works: [],
    institutions: []
  });
  
  // Dynamic fields for entity
  const { fields: dynamicFields } = useDynamicFields(entityType);
  
  // Standard data loading pattern
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (entity && open) {
        setLoading(true);
        try {
          // Load gallery images
          if (entity.id) {
            try {
              const galleryResponse = await axios.get(`/api/images/gallery/${entityType}/${entity.id}`);
              if (galleryResponse.data.success) {
                setGallery(galleryResponse.data.images || []);
              }
            } catch (galleryError) {
              console.warn(`Could not load gallery for ${entityType} in modal:`, galleryError);
            }

            // Load related entities based on type
            const relatedEndpoints = getRelatedEndpoints(entityType, entity.id);
            const relatedResults = {};
            
            for (const [key, endpoint] of Object.entries(relatedEndpoints)) {
              try {
                const response = await axios.get(endpoint);
                if (response.data.success) {
                  relatedResults[key] = response.data[key] || [];
                }
              } catch (error) {
                console.warn(`Could not load ${key} for ${entityType} in modal:`, error);
                relatedResults[key] = [];
              }
            }
            
            setRelatedData(relatedResults);
          }
          setLoading(false);
        } catch (error) {
          console.error('Eroare la încărcarea datelor asociate:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [entity, open, entityType]);

  // Standard URL formatting function
  const formatExternalUrl = (url, baseUrl, path = '') => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    
    // Special handling for Wikipedia URLs
    if (baseUrl.includes('wikipedia.org')) {
      let pageName = url;
      
      // Remove any Wikipedia base URL if partially provided
      if (pageName.includes('wikipedia.org/wiki/')) {
        pageName = pageName.split('wikipedia.org/wiki/')[1];
      }
      
      // Clean and format the page name
      pageName = pageName
        .replace(/\s+/g, '_')           // Replace spaces with underscores
        .replace(/[^\w\u0080-\uFFFF_.-]/g, '') // Remove invalid characters, keep Unicode
        .replace(/_+/g, '_');           // Remove duplicate underscores
      
      return `${baseUrl}${pageName}`;
    }
    
    // For other URLs (IMDb, Cinemagia, etc.)
    return `${baseUrl}${path}${url}`;
  };

  // Standard date formatting function
  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateString;
    }
  };

  // Helper function to get related endpoints based on entity type
  const getRelatedEndpoints = (type, id) => {
    const endpoints = {};
    
    switch (type) {
      case 'person':
        endpoints.works = `/api/persons/${id}/works`;
        endpoints.productions = `/api/persons/${id}/productions`;
        break;
      case 'production':
        endpoints.persons = `/api/productions/${id}/persons`;
        endpoints.works = `/api/productions/${id}/works`;
        break;
      case 'work':
        endpoints.persons = `/api/works/${id}/persons`;
        endpoints.productions = `/api/works/${id}/productions`;
        break;
      case 'institution':
        endpoints.persons = `/api/institutions/${id}/persons`;
        endpoints.productions = `/api/institutions/${id}/productions`;
        break;
    }
    
    return endpoints;
  };

  // Standard navigation handlers
  const handleViewProfile = (item, type) => {
    onClose();
    navigate(`/${type}/${item.id}`);
  };

  const handleShareProfile = () => {
    const url = `${window.location.origin}/${entityType}/${entity.id}`;
    if (navigator.share) {
      navigator.share({
        title: getEntityTitle(entity, entityType),
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      // TODO: Show toast notification
    }
  };

  // Helper function to get entity title based on type
  const getEntityTitle = (entity, type) => {
    switch (type) {
      case 'person':
        return `${entity.first_name || ''} ${entity.last_name || ''}`.trim();
      case 'production':
        return entity.title || '';
      case 'work':
        return entity.name_ro || entity.title || entity.name_original || '';
      case 'institution':
        return entity.name || '';
      default:
        return '';
    }
  };

  // Helper function to get entity icon based on type
  const getEntityIcon = (type) => {
    const icons = {
      person: 'fas fa-user',
      production: 'fas fa-theater-masks',
      work: 'fas fa-book',
      institution: 'fas fa-building'
    };
    return icons[type] || 'fas fa-info-circle';
  };

  if (!entity) return null;

  const title = getEntityTitle(entity, entityType);
  const icon = getEntityIcon(entityType);

  return (
    <Modal open={open} onClose={onClose} maxWidth="w-4/5 max-w-6xl">
      <div className="space-y-4">
        {/* Standard Header */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-4 pb-4 border-b border-gray-200">
          {/* Entity Image */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
              {entity.image || entity.image_url ? (
                <img 
                  src={entity.image || entity.image_url} 
                  alt={title} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div className={`w-full h-full flex justify-center items-center ${(entity.image || entity.image_url) ? 'hidden' : 'flex'}`}>
                <i className={`${icon} text-xl text-gray-400`}></i>
              </div>
            </div>
          </div>

          {/* Entity Title and Info */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            {/* Entity-specific subtitle would go here */}
            
            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 mt-3">
              <button
                onClick={() => handleViewProfile(entity, entityType)}
                className="flex items-center px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <i className="fas fa-eye mr-1.5"></i>
                Vizualizează pagina
              </button>
              
              <button
                onClick={handleShareProfile}
                className="flex items-center px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
              >
                <i className="fas fa-share-alt mr-1.5"></i>
                Partajează
              </button>
            </div>
          </div>
        </div>

        {/* Content Area - This would be customized per entity type */}
        <div className="space-y-4">
          {/* Basic Information Section */}
          {/* Related Entities Section */}
          {/* Gallery Section */}
          {/* Dynamic Fields */}
          <DynamicFieldsDisplay 
            fields={dynamicFields} 
            data={entity} 
            entityType={entityType}
          />
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="text-center py-4">
            <div className="inline-flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mr-2"></div>
              <span className="text-sm text-gray-600">Se încarcă informațiile suplimentare...</span>
            </div>
          </div>
        )}

        {/* Social Share Buttons */}
        <div className="pt-4 border-t border-gray-200">
          <SocialShareButtons 
            url={`${window.location.origin}/${entityType}/${entity.id}`}
            title={title}
          />
        </div>
      </div>
    </Modal>
  );
};

export default StandardProfileModal;
