import React, { useState } from 'react';

const InstitutionPreview = ({ institution, onClose, onEdit }) => {
  const [activeTab, setActiveTab] = useState('general');

  // Helper function to get institution type label
  const getTypeLabel = (typeId) => {
    const types = {
      '1': 'Teatru',
      '2': 'Operă',
      '3': 'Filarmonică',
      '4': 'Universitate',
      '5': 'Școală',
      '6': 'Conservator',
      '7': 'Centru Cultural',
      '8': 'Muzeu',
      '9': 'Altele'
    };
    return types[typeId] || 'Necunoscut';
  };

  const tabs = [
    { id: 'general', label: 'General', icon: 'fas fa-info-circle' },
    { id: 'contact', label: 'Contact', icon: 'fas fa-address-book' },
    { id: 'description', label: 'Descriere', icon: 'fas fa-file-alt' },
    { id: 'media', label: 'Media', icon: 'fas fa-images' },
    { id: 'links', label: 'Linkuri', icon: 'fas fa-link' }
  ];

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900 mb-1">
              {institution.name}
            </h2>
            {institution.name_en && (
              <p className="text-sm text-gray-600 italic">{institution.name_en}</p>
            )}
            {institution.short_name && (
              <p className="text-sm text-gray-500">({institution.short_name})</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onEdit}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
            >
              <i className="fas fa-edit mr-1"></i>
              Editează
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times text-xl"></i>
            </button>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-4">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            institution.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            <i className={`fas fa-circle text-xs mr-1 ${institution.isActive ? 'text-green-400' : 'text-red-400'}`}></i>
            {institution.isActive ? 'Activă' : 'Inactivă'}
          </span>
        </div>

        {/* Tabs Navigation */}
        <div className="border-b mb-4">
          <div className="flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <i className={`${tab.icon} mr-2`}></i>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="max-h-96 overflow-y-auto">
          {/* General Tab */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tip</label>
                  <p className="mt-1 text-sm text-gray-900">{getTypeLabel(institution.type_id)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">An înființare</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.founded_year || '-'}</p>
                </div>
                {institution.closed_year && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">An închidere</label>
                    <p className="mt-1 text-sm text-gray-900">{institution.closed_year}</p>
                  </div>
                )}
                {institution.director && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Director</label>
                    <p className="mt-1 text-sm text-gray-900">{institution.director}</p>
                  </div>
                )}
                {institution.capacity && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Capacitate</label>
                    <p className="mt-1 text-sm text-gray-900">{institution.capacity} locuri</p>
                  </div>
                )}
              </div>

              {/* Additional Info */}
              {(institution.mission || institution.vision || institution.history) && (
                <div className="space-y-3 pt-4 border-t">
                  {institution.mission && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Misiune</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.mission}</p>
                    </div>
                  )}
                  {institution.vision && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Viziune</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.vision}</p>
                    </div>
                  )}
                  {institution.history && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Istoric</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.history}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contact Tab */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Adresă</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.address || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Oraș</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.city || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Județ</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.county || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Țară</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.country || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Cod poștal</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.postal_code || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Telefon</label>
                  <p className="mt-1 text-sm text-gray-900">{institution.telephone || institution.phone || '-'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  {institution.email ? (
                    <a href={`mailto:${institution.email}`} className="mt-1 text-sm text-blue-600 hover:underline">
                      {institution.email}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">-</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Website</label>
                  {institution.website ? (
                    <a href={institution.website} target="_blank" rel="noopener noreferrer" 
                       className="mt-1 text-sm text-blue-600 hover:underline">
                      {institution.website}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">-</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Description Tab */}
          {activeTab === 'description' && (
            <div className="space-y-4">
              {institution.narrative || institution.description ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descriere</label>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">
                    {institution.narrative || institution.description}
                  </p>
                </div>
              ) : null}
              
              {institution.narrative_en || institution.description_en ? (
                <div className="pt-4 border-t">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descriere (Engleză)</label>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">
                    {institution.narrative_en || institution.description_en}
                  </p>
                </div>
              ) : null}

              {(institution.awards || institution.notable_productions || institution.activities || institution.achievements) && (
                <div className="space-y-3 pt-4 border-t">
                  {institution.awards && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Premii</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.awards}</p>
                    </div>
                  )}
                  {institution.notable_productions && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Producții notabile</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.notable_productions}</p>
                    </div>
                  )}
                  {institution.activities && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Activități</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.activities}</p>
                    </div>
                  )}
                  {institution.achievements && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Realizări</label>
                      <p className="text-sm text-gray-900 whitespace-pre-wrap">{institution.achievements}</p>
                    </div>
                  )}
                </div>
              )}

              {!institution.narrative && !institution.description && !institution.narrative_en && !institution.description_en && (
                <p className="text-sm text-gray-500 italic">Nu există descriere disponibilă.</p>
              )}
            </div>
          )}

          {/* Media Tab */}
          {activeTab === 'media' && (
            <div className="space-y-4">
              {/* Logo/Profile Image */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Logo / Imagine profil</label>
                {institution.image_url ? (
                  <img 
                    src={institution.image_url} 
                    alt={institution.name}
                    className="w-32 h-32 object-cover rounded-lg border border-gray-200"
                    onError={(e) => {
                      e.target.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                ) : (
                  <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                    <i className="fas fa-building text-gray-400 text-3xl"></i>
                  </div>
                )}
              </div>

              {/* Gallery */}
              {institution.gallery && institution.gallery.length > 0 && (
                <div className="pt-4 border-t">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Galerie</label>
                  <div className="grid grid-cols-4 gap-2">
                    {institution.gallery.map((image, index) => (
                      <img 
                        key={index}
                        src={image.url} 
                        alt={`${institution.name} - ${index + 1}`}
                        className="w-full h-24 object-cover rounded border border-gray-200"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Links Tab */}
          {activeTab === 'links' && (
            <div className="space-y-3">
              {institution.facebook_url && (
                <div className="flex items-center gap-2">
                  <i className="fab fa-facebook text-blue-600 w-5"></i>
                  <a href={institution.facebook_url} target="_blank" rel="noopener noreferrer" 
                     className="text-sm text-blue-600 hover:underline">
                    Facebook
                  </a>
                </div>
              )}
              {institution.instagram_url && (
                <div className="flex items-center gap-2">
                  <i className="fab fa-instagram text-pink-600 w-5"></i>
                  <a href={institution.instagram_url} target="_blank" rel="noopener noreferrer" 
                     className="text-sm text-blue-600 hover:underline">
                    Instagram
                  </a>
                </div>
              )}              {institution.twitter_url && (
                <div className="flex items-center gap-2">
                  <div className="w-5 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current text-gray-800">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  </div>
                  <a href={institution.twitter_url} target="_blank" rel="noopener noreferrer" 
                     className="text-sm text-blue-600 hover:underline">
                    X (Twitter)
                  </a>
                </div>
              )}
              {institution.youtube_url && (
                <div className="flex items-center gap-2">
                  <i className="fab fa-youtube text-red-600 w-5"></i>
                  <a href={institution.youtube_url} target="_blank" rel="noopener noreferrer" 
                     className="text-sm text-blue-600 hover:underline">
                    YouTube
                  </a>
                </div>
              )}
              {institution.wikipedia_url && (
                <div className="flex items-center gap-2">
                  <i className="fab fa-wikipedia-w text-gray-600 w-5"></i>
                  <a href={institution.wikipedia_url} target="_blank" rel="noopener noreferrer" 
                     className="text-sm text-blue-600 hover:underline">
                    Wikipedia
                  </a>
                </div>
              )}
              
              {!institution.facebook_url && !institution.instagram_url && !institution.twitter_url && 
               !institution.youtube_url && !institution.wikipedia_url && (
                <p className="text-sm text-gray-500 italic">Nu există linkuri externe disponibile.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstitutionPreview;
