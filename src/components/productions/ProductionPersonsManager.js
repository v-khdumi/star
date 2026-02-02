import React, { useState } from 'react';
import apiClient from '../../services/apiClient';

/**
 * ProductionPersonsManager - Component pentru gestionarea distribuției și echipei de creație
 * Permite adăugarea, editarea și ștergerea persoanelor asociate unui spectacol
 */
const ProductionPersonsManager = ({ productionId, relatedPersons = [], onPersonsUpdated }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [role, setRole] = useState('');
  const [roleType, setRoleType] = useState('actor'); // actor, creative_team
  const [loading, setLoading] = useState(false);
  const [savingPersonId, setSavingPersonId] = useState(null);

  // Role type options
  const roleTypeOptions = [
    { value: 'actor', label: 'Actor / Distribuție' },
    { value: 'director', label: 'Regizor' },
    { value: 'assistant_director', label: 'Regizor asistent' },
    { value: 'scenographer', label: 'Scenograf' },
    { value: 'costume_designer', label: 'Designer costume' },
    { value: 'lighting_designer', label: 'Lighting designer' },
    { value: 'sound_designer', label: 'Sound designer' },
    { value: 'music_composer', label: 'Compozitor' },
    { value: 'choreographer', label: 'Coregraf' },
    { value: 'dramaturg', label: 'Dramaturg' },
    { value: 'producer', label: 'Producător' },
    { value: 'stage_manager', label: 'Regizor tehnic' },
    { value: 'other', label: 'Alt rol' }
  ];

  // Search for persons
  const handleSearch = async (term) => {
    setSearchTerm(term);
    if (term.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.get(`/persons/search?q=${encodeURIComponent(term)}`);
      const results = response.data?.data || response.data || [];
      setSearchResults(Array.isArray(results) ? results : []);
    } catch (error) {
      console.error('Error searching persons:', error);
      setSearchResults([]);
    }
    setLoading(false);
  };

  // Select a person from search
  const handleSelectPerson = (person) => {
    setSelectedPerson(person);
    setSearchTerm('');
    setSearchResults([]);
  };

  // Add person to production
  const handleAddPerson = async () => {
    if (!selectedPerson || !role.trim()) {
      alert('Selectați o persoană și specificați rolul.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post(`/productions/${productionId}/persons`, {
        person_id: selectedPerson.id,
        role: role.trim(),
        role_type: roleType
      });

      // Refresh the list
      const response = await apiClient.get(`/productions/${productionId}/persons`);
      onPersonsUpdated(response.data || []);

      // Reset form
      setSelectedPerson(null);
      setRole('');
      setRoleType('actor');
      setIsAdding(false);
    } catch (error) {
      console.error('Error adding person to production:', error);
      alert('Eroare la adăugarea persoanei.');
    }
    setLoading(false);
  };

  // Remove person from production
  const handleRemovePerson = async (personId, linkId) => {
    if (!window.confirm('Sigur doriți să eliminați această persoană din spectacol?')) return;

    setSavingPersonId(personId);
    try {
      // Try to delete by link ID first, then by person ID
      const deleteId = linkId || personId;
      await apiClient.delete(`/productions/${productionId}/persons/${deleteId}`);

      // Refresh the list
      const response = await apiClient.get(`/productions/${productionId}/persons`);
      onPersonsUpdated(response.data || []);
    } catch (error) {
      console.error('Error removing person from production:', error);
      alert('Eroare la eliminarea persoanei.');
    }
    setSavingPersonId(null);
  };

  // Group persons by role type
  const groupedPersons = React.useMemo(() => {
    const groups = {
      creative_team: [],
      cast: []
    };

    relatedPersons.forEach(person => {
      const isCreativeTeam = ['director', 'assistant_director', 'scenographer', 'costume_designer', 
        'lighting_designer', 'sound_designer', 'music_composer', 'choreographer', 'dramaturg', 
        'producer', 'stage_manager'].includes(person.role_type);
      
      if (isCreativeTeam) {
        groups.creative_team.push(person);
      } else {
        groups.cast.push(person);
      }
    });

    return groups;
  }, [relatedPersons]);

  const PersonCard = ({ person }) => (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
          {person.image_url ? (
            <img src={person.image_url} alt="" className="w-full h-full rounded-full object-cover" />
          ) : (
            <i className="fas fa-user text-indigo-500"></i>
          )}
        </div>
        <div>
          <p className="font-medium text-gray-800">
            {person.name || person.full_name || `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană'}
          </p>
          <p className="text-sm text-indigo-600">{person.role || person.character_name || 'Rol nespecificat'}</p>
        </div>
      </div>
      <button
        onClick={() => handleRemovePerson(person.person_id || person.id, person.link_id)}
        disabled={savingPersonId === (person.person_id || person.id)}
        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50"
        title="Elimină din spectacol"
      >
        {savingPersonId === (person.person_id || person.id) ? (
          <i className="fas fa-spinner fa-spin"></i>
        ) : (
          <i className="fas fa-times"></i>
        )}
      </button>
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-white">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-800 flex items-center">
            <i className="fas fa-users text-indigo-500 mr-2"></i>
            Distribuție și Echipă de creație
            {relatedPersons.length > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full">
                {relatedPersons.length}
              </span>
            )}
          </h3>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <i className="fas fa-plus mr-1"></i>
              Adaugă persoană
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        {/* Add person form */}
        {isAdding && (
          <div className="mb-6 p-4 bg-indigo-50 rounded-lg border border-indigo-100">
            <h4 className="font-medium text-indigo-900 mb-3">Adaugă persoană nouă</h4>
            
            {/* Search input */}
            <div className="relative mb-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Caută persoană după nume..."
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>

            {/* Search results */}
            {searchResults.length > 0 && !selectedPerson && (
              <div className="mb-3 border border-gray-200 rounded-md max-h-40 overflow-y-auto bg-white">
                {searchResults.map((person) => (
                  <div
                    key={person.id}
                    onClick={() => handleSelectPerson(person)}
                    className="p-2 hover:bg-indigo-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  >
                    <span className="font-medium">
                      {person.name || person.full_name || `${person.first_name || ''} ${person.last_name || ''}`.trim()}
                    </span>
                    {person.profession && (
                      <span className="text-gray-500 text-sm ml-2">({person.profession})</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Loading */}
            {loading && searchTerm.length >= 2 && (
              <div className="mb-3 text-center py-2">
                <i className="fas fa-spinner fa-spin text-indigo-500"></i>
              </div>
            )}

            {/* Selected person */}
            {selectedPerson && (
              <div className="mb-3 p-3 bg-white rounded-md border border-indigo-200">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-indigo-900">
                    {selectedPerson.name || selectedPerson.full_name || `${selectedPerson.first_name || ''} ${selectedPerson.last_name || ''}`.trim()}
                  </span>
                  <button
                    onClick={() => setSelectedPerson(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>
              </div>
            )}

            {/* Role type select */}
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Tip rol</label>
              <select
                value={roleType}
                onChange={(e) => setRoleType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
              >
                {roleTypeOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Role input */}
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {roleType === 'actor' ? 'Personaj / Rol' : 'Funcție'}
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder={roleType === 'actor' ? 'ex: Hamlet, Ofelia...' : 'ex: Regizor, Scenograf...'}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleAddPerson}
                disabled={!selectedPerson || !role.trim() || loading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-1"></i>
                    Se salvează...
                  </>
                ) : (
                  <>
                    <i className="fas fa-check mr-1"></i>
                    Adaugă
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setSelectedPerson(null);
                  setRole('');
                  setSearchTerm('');
                  setSearchResults([]);
                }}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
              >
                Anulează
              </button>
            </div>
          </div>
        )}

        {/* Creative Team Section */}
        {groupedPersons.creative_team.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
              <i className="fas fa-users-cog text-purple-500 mr-2"></i>
              Echipa de creație ({groupedPersons.creative_team.length})
            </h4>
            <div className="space-y-2">
              {groupedPersons.creative_team.map((person, index) => (
                <PersonCard key={person.link_id || person.id || index} person={person} />
              ))}
            </div>
          </div>
        )}

        {/* Cast Section */}
        {groupedPersons.cast.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
              <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
              Distribuție ({groupedPersons.cast.length})
            </h4>
            <div className="space-y-2">
              {groupedPersons.cast.map((person, index) => (
                <PersonCard key={person.link_id || person.id || index} person={person} />
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {relatedPersons.length === 0 && !isAdding && (
          <div className="text-center py-8">
            <i className="fas fa-users text-gray-300 text-4xl mb-3"></i>
            <p className="text-gray-500 mb-3">Nu există persoane asociate acestui spectacol.</p>
            <button
              onClick={() => setIsAdding(true)}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <i className="fas fa-plus mr-1"></i>
              Adaugă prima persoană
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductionPersonsManager;