import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import StandardCard from '../../components/common/StandardCard';
import StandardButton from '../../components/common/StandardButton';
import StandardAlert from '../../components/common/StandardAlert';
import apiClient from '../../services/apiClient';

const ImageManagementPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [selectedEntity, setSelectedEntity] = useState('persons'); // persons, works, institutions, productions
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [filter, setFilter] = useState('all'); // all, with-images, without-images
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  // Entity configurations
  const entityConfig = {
    persons: {
      label: 'Persoane',
      icon: 'fas fa-users',
      endpoint: '/persons',
      idField: 'id',
      nameFields: ['first_name', 'last_name'],
      galleryEndpoint: (id) => `/images/gallery/person/${id}`
    },
    works: {
      label: 'Lucrări',
      icon: 'fas fa-book',
      endpoint: '/works',
      idField: 'id',
      nameFields: ['title'],
      galleryEndpoint: (id) => `/images/gallery/work/${id}`
    },
    institutions: {
      label: 'Instituții',
      icon: 'fas fa-building',
      endpoint: '/institutions',
      idField: 'id',
      nameFields: ['name'],
      galleryEndpoint: (id) => `/images/gallery/institution/${id}`
    },
    productions: {
      label: 'Producții',
      icon: 'fas fa-theater-masks',
      endpoint: '/productions',
      idField: 'id',
      nameFields: ['title_ro', 'title'],
      galleryEndpoint: (id) => `/images/gallery/production/${id}`
    }
  };
  const config = entityConfig[selectedEntity];

  // Fetch items
  const fetchItems = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.get(config.endpoint, {
        params: {
          page: currentPage,
          limit: itemsPerPage
        }
      });      if (response.data.success) {
        let fetchedItems = response.data.data || [];
        
        // Check images for each item
        const itemsWithImageStatus = await Promise.all(
          fetchedItems.map(async (item) => {
            try {
              const galleryResponse = await apiClient.get(config.galleryEndpoint(item[config.idField]));
              const hasImages = galleryResponse.data.success && 
                               galleryResponse.data.images && 
                               galleryResponse.data.images.length > 0;
              
              return {
                ...item,
                hasImages,
                imageCount: hasImages ? galleryResponse.data.images.length : 0,
                primaryImage: hasImages ? galleryResponse.data.images[0]?.url : null
              };
            } catch (err) {
              console.error(`Error fetching gallery for item ${item[config.idField]}:`, err);
              return {
                ...item,
                hasImages: false,
                imageCount: 0,
                primaryImage: null
              };
            }
          })
        );

        console.log('📊 Items with image status:', itemsWithImageStatus.length);
        console.log('🔍 Applied filter:', filter);

        // Apply filter
        let filteredItems = itemsWithImageStatus;
        if (filter === 'with-images') {
          filteredItems = itemsWithImageStatus.filter(item => item.hasImages);
          console.log('✅ Items with images:', filteredItems.length);
        } else if (filter === 'without-images') {
          filteredItems = itemsWithImageStatus.filter(item => !item.hasImages);
          console.log('❌ Items without images:', filteredItems.length);
        }

        setItems(filteredItems);
        setTotal(filteredItems.length);
        console.log('📦 Final items to display:', filteredItems.length);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
      setError('Eroare la încărcarea datelor');
    } finally {      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEntity, currentPage, filter]);

  const handleEdit = (item) => {
    const routes = {
      persons: `/persoane/${item.id}/edit`,
      works: `/lucrari/${item.id}/edit`,
      institutions: `/institutii/${item.id}/edit`,
      productions: `/productii/${item.id}/edit`
    };
    navigate(routes[selectedEntity]);
  };

  const getItemName = (item) => {
    return config.nameFields
      .map(field => item[field])
      .filter(Boolean)
      .join(' ');
  };

  return (
    <AdminLayout
      title="Gestionare imagini"
      subtitle="Vizualizează și gestionează imaginile din aplicație"
    >
      <div className="space-y-6">
        {/* Success and Error Messages */}
        {success && (
          <StandardAlert variant="success" dismissible onDismiss={() => setSuccess('')}>
            {success}
          </StandardAlert>
        )}
        {error && (
          <StandardAlert variant="error" dismissible onDismiss={() => setError(null)}>
            {error}
          </StandardAlert>
        )}        {/* Entity Selector */}
        <StandardCard className="shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold mb-4 text-gray-900">
            <i className="fas fa-layer-group mr-2 text-primary-600"></i>
            Selectează tipul de conținut
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(entityConfig).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => {
                  setSelectedEntity(key);
                  setCurrentPage(1);
                }}
                className={`p-4 rounded-lg shadow-sm border transition-all ${
                  selectedEntity === key
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                }`}
              >
                <i className={`${cfg.icon} text-2xl mb-2`}></i>
                <div className="font-medium">{cfg.label}</div>
              </button>
            ))}
          </div>
        </StandardCard>

        {/* Filter Options */}
        <StandardCard className="shadow-sm border border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {config.label}
              </h3>
              <p className="text-sm text-gray-600">Total: {total} item(e)</p>
            </div>
            
            <div className="flex gap-2">
              <StandardButton
                variant={filter === 'all' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setFilter('all');
                  setCurrentPage(1);
                }}
                className="shadow-sm border border-gray-200"
              >
                <i className="fas fa-list mr-1"></i>
                Toate
              </StandardButton>
              <StandardButton
                variant={filter === 'with-images' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setFilter('with-images');
                  setCurrentPage(1);
                }}
                className="shadow-sm border border-gray-200"
              >
                <i className="fas fa-image mr-1"></i>
                Cu imagini
              </StandardButton>
              <StandardButton
                variant={filter === 'without-images' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setFilter('without-images');
                  setCurrentPage(1);
                }}
                className="shadow-sm border border-gray-200"
              >
                <i className="fas fa-image-slash mr-1"></i>
                Fără imagini
              </StandardButton>
            </div>
          </div>
        </StandardCard>

        {/* Items List */}
        <StandardCard className="shadow-sm border border-gray-200">
          {loading ? (
            <div className="text-center py-12">
              <i className="fas fa-spinner fa-spin text-4xl text-gray-400 mb-4"></i>
              <p className="text-gray-600">Se încarcă...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-inbox text-4xl text-gray-300 mb-4"></i>
              <p className="text-gray-600">Nu există itemi în această categorie</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item[config.idField]}
                  className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-gray-50 transition-all"
                >
                  {/* Image Preview */}
                  <div className="w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                    {item.primaryImage ? (
                      <img
                        src={item.primaryImage}
                        alt={getItemName(item)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <i className={`${config.icon} text-2xl`}></i>
                      </div>
                    )}
                  </div>

                  {/* Item Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900 truncate">
                      {getItemName(item)}
                    </h4>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        item.hasImages 
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {item.hasImages 
                          ? `${item.imageCount} ${item.imageCount === 1 ? 'imagine' : 'imagini'}`
                          : 'Fără imagini'}
                      </span>
                      <span className="text-xs text-gray-500">
                        ID: {item[config.idField]}
                      </span>
                    </div>
                  </div>                  {/* Actions */}
                  <StandardButton
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(item)}
                    className="shadow-sm border border-gray-200"
                  >
                    <i className="fas fa-edit mr-1"></i>
                    Editează
                  </StandardButton>
                </div>
              ))}
            </div>
          )}
        </StandardCard>        {/* Pagination */}
        {total > itemsPerPage && (
          <div className="flex justify-center gap-2">
            <StandardButton
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="shadow-sm border border-gray-200"
            >
              <i className="fas fa-chevron-left mr-1"></i>
              Anterior
            </StandardButton>
            <span className="px-4 py-2 text-sm text-gray-700">
              Pagina {currentPage} din {Math.ceil(total / itemsPerPage)}
            </span>
            <StandardButton
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage(p => Math.min(Math.ceil(total / itemsPerPage), p + 1))}
              disabled={currentPage >= Math.ceil(total / itemsPerPage)}
              className="shadow-sm border border-gray-200"
            >
              Următor
              <i className="fas fa-chevron-right ml-1"></i>
            </StandardButton>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default ImageManagementPage;
