import React, { useState, useEffect } from 'react';
import Modal from '../Modal';

/**
 * Popup cu detaliile unei instituții
 */
const InstitutionDetailsPopup = ({ institution, open, onClose }) => {
  // State pentru informații suplimentare
  const [loading, setLoading] = useState(false);
    
  // Încărcarea informațiilor suplimentare când se deschide modalul
  useEffect(() => {
    const fetchRelatedData = async () => {
      if (institution && open) {
        setLoading(true);
        try {
          // Dacă avem deja toate informațiile în obiectul institution, nu mai trebuie să facem cereri suplimentare
          setLoading(false);
        } catch (error) {
          console.error('Eroare la încărcarea datelor asociate:', error);
          setLoading(false);
        }
      }
    };
    
    fetchRelatedData();
  }, [institution, open]);
  
  // Verifică dacă există o instituție
  if (!institution) return null;
  
  // Extrage valorile din instituție, luând în considerare diferite formate posibile
  const name = institution.name || '';
  const imageUrl = institution.imageUrl || institution.image || '';
  const type = institution.type || '';
  const typeName = getTypeName(type);
  const description = institution.description || '';
  const foundedYear = institution.foundedYear || institution.founded_year || '';
  
  // Adresă
  const street = institution.address?.street || institution.address || '';
  const city = institution.address?.city || institution.city || '';
  const county = institution.address?.county || institution.county || '';
  const country = institution.address?.country || institution.country || 'România';
  const postalCode = institution.address?.postalCode || institution.postal_code || '';
  
  // Contact
  const email = institution.contact?.email || institution.contact_email || '';
  const phone = institution.contact?.phone || institution.contact_phone || '';
  const website = institution.contact?.website || institution.website || '';
  
  // Convertește tipul instituției într-un nume afișabil
  function getTypeName(typeCode) {
    const typeMap = {
      'theater': 'Teatru',
      'opera': 'Operă',
      'philharmonic': 'Filarmonică',
      'cultural-center': 'Centru cultural',
      'other': 'Altele'
    };
    
    return typeMap[typeCode] || typeCode || 'Necunoscut';
  }
  
  // Formatează URL-ul website-ului
  const formatWebsiteUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `https://${url}`;
  };
  
  const formattedWebsiteUrl = formatWebsiteUrl(website);
    return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-3xl">
      <div className="overflow-hidden">
        {/* Antet cu background gradient și imagine */}
        <div className="relative h-48 bg-gradient-to-r from-indigo-700 to-blue-500 -mx-6 -mt-6">
          <div className="absolute inset-0 opacity-20" style={{ 
            backgroundImage: 'url(/assets/images/pattern.png)',
            backgroundRepeat: 'repeat',
            backgroundSize: '120px',
          }}></div>
          
          {/* Imagine instituție */}
          <div className="absolute -bottom-16 left-6 w-32 h-32 rounded-lg overflow-hidden border-4 border-white shadow-lg">
            {imageUrl ? (
              <img 
                src={imageUrl} 
                alt={name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                  e.target.parentNode.classList.add('flex', 'justify-center', 'items-center', 'bg-gray-100');
                  const fallbackIcon = document.createElement('i');
                  fallbackIcon.className = 'fas fa-building text-4xl text-gray-300';
                  e.target.parentNode.appendChild(fallbackIcon);
                }}
              />
            ) : (
              <div className="w-full h-full flex justify-center items-center bg-gray-100">
                <i className="fas fa-building text-4xl text-gray-300"></i>
              </div>
            )}
          </div>
          
          {/* Nume și tip */}
          <div className="absolute bottom-3 left-44 right-6 text-white">
            <h2 className="text-2xl font-bold">{name}</h2>
            {typeName && (
              <p className="text-indigo-100 font-medium">{typeName}</p>
            )}
          </div>
        </div>
        
        {/* Spațiu pentru imaginea instituției */}
        <div className="h-16"></div>        
        {/* Conținutul profilului - informații principale */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          {/* Coloana stângă - informații de contact și locație */}
          <div className="md:col-span-1">
            <div className="space-y-4">
              {/* Informații de bază */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Informații generale
                </h3>
                
                <div className="space-y-2 text-sm">
                  {foundedYear && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">An înființare:</div>
                      <div className="text-gray-900 font-medium flex-1">{foundedYear}</div>
                    </div>
                  )}
                  
                  {typeName && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28">Tip:</div>
                      <div className="text-gray-900 font-medium flex-1">{typeName}</div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Adresă */}
              {(street || city || county || country) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-map-marker-alt text-indigo-500 mr-2"></i>
                    Adresă
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    {street && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Stradă:</div>
                        <div className="text-gray-900 font-medium flex-1">{street}</div>
                      </div>
                    )}
                    
                    {city && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Localitate:</div>
                        <div className="text-gray-900 font-medium flex-1">{city}</div>
                      </div>
                    )}
                    
                    {county && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Județ:</div>
                        <div className="text-gray-900 font-medium flex-1">{county}</div>
                      </div>
                    )}
                    
                    {country && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Țară:</div>
                        <div className="text-gray-900 font-medium flex-1">{country}</div>
                      </div>
                    )}
                    
                    {postalCode && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Cod poștal:</div>
                        <div className="text-gray-900 font-medium flex-1">{postalCode}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Informații de contact */}
              {(email || phone || formattedWebsiteUrl) && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <i className="fas fa-address-book text-indigo-500 mr-2"></i>
                    Contact
                  </h3>
                  
                  <div className="space-y-2">
                    {email && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Email:</div>
                        <div className="text-gray-900 font-medium flex-1 break-all">
                          <a href={`mailto:${email}`} className="text-indigo-600 hover:underline">{email}</a>
                        </div>
                      </div>
                    )}
                    
                    {phone && (
                      <div className="flex items-start">
                        <div className="text-gray-500 w-28">Telefon:</div>
                        <div className="text-gray-900 font-medium flex-1">
                          <a href={`tel:${phone}`} className="text-indigo-600 hover:underline">{phone}</a>
                        </div>
                      </div>
                    )}
                    
                    {formattedWebsiteUrl && (
                      <a 
                        href={formattedWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center p-2 rounded-md hover:bg-indigo-50 transition-colors mt-2"
                      >
                        <i className="fas fa-globe text-lg w-6 text-blue-500"></i>
                        <span className="text-sm text-indigo-600 ml-2 truncate">Website oficial</span>
                        <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Coloana dreaptă - descriere și alte informații */}
          <div className="md:col-span-2">            
            {/* Descriere */}
            {description && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {description}
                </div>
              </div>
            )}
            
            {/* Metadata */}
            {institution.created_at && (
              <div className="text-xs text-gray-500 mt-6 pt-4 border-t">
                <p>
                  ID: {institution.id} | 
                  Creat la: {new Date(institution.created_at).toLocaleDateString('ro-RO')}
                  {institution.updated_at && ` | Ultima modificare: ${new Date(institution.updated_at).toLocaleDateString('ro-RO')}`}
                </p>
              </div>
            )}
            
            {/* Loading state */}
            {loading && (
              <div className="flex justify-center items-center p-4">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-500"></div>
                <span className="ml-2 text-gray-600 text-sm">Se încarcă datele asociate...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>  );
};

export default InstitutionDetailsPopup;
