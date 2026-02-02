// Rewritten team tab with normalized database relationships for credits and roles

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import TeamCreditRow from './TeamCreditRow';
import TeamRoleRow from './TeamRoleRow';
import Modal from '../Modal';
import QuickAddPerson from '../common/QuickAddPerson';
import QuickAddInstitution from '../common/QuickAddInstitution';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

const ProductionTeamTab = ({ 
  productionId,
  formData = {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride,
  readOnlyMode = false
}) => {
  // State for credits (Prestații)
  const [credits, setCredits] = useState([]);
  const [loadingCredits, setLoadingCredits] = useState(false);

  // State for roles (Distribuție)
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  // Modal state for quick-add person
  const [showPersonModal, setShowPersonModal] = useState(false);
  const [personModalCallback, setPersonModalCallback] = useState(null);

  // Modal state for quick-add institution
  const [showInstitutionModal, setShowInstitutionModal] = useState(false);
  const [institutionModalCallback, setInstitutionModalCallback] = useState(null);
  // Load credits and roles when production ID changes
  useEffect(() => {
    if (productionId) {
      loadCredits();
      loadRoles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productionId]);

  // ============= CREDITS (PRESTAȚII) =============

  const loadCredits = async () => {
    if (!productionId) return;
    
    setLoadingCredits(true);
    try {
      const response = await axios.get(`${API_URL}/productions/${productionId}/credits`);
      if (response.data.success) {
        setCredits(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error loading credits:', error);
    } finally {
      setLoadingCredits(false);
    }
  };

  const handleAddCredit = async () => {
    if (!productionId) {
      alert('Salvați mai întâi producția pentru a adăuga echipa.');
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/productions/${productionId}/credits`, {
        credit_type: 'Regizor',
        person_id: null,
        institution_id: null
      });
      
      if (response.data.success) {
        setCredits([...credits, response.data.data]);
      }
    } catch (error) {
      console.error('❌ Error adding credit:', error);
      alert('Eroare la adăugarea credit-ului');
    }
  };

  const handleUpdateCredit = async (creditId, updates) => {
    try {
      const response = await axios.put(
        `${API_URL}/productions/${productionId}/credits/${creditId}`,
        updates
      );
      
      if (response.data.success) {
        setCredits(credits.map(c => c.id === creditId ? response.data.data : c));
      }
    } catch (error) {
      console.error('❌ Error updating credit:', error);
      alert('Eroare la actualizarea credit-ului');
    }
  };

  const handleDeleteCredit = async (creditId) => {
    if (!window.confirm('Sigur doriți să ștergeți acest credit?')) return;

    try {
      await axios.delete(`${API_URL}/productions/${productionId}/credits/${creditId}`);
      setCredits(credits.filter(c => c.id !== creditId));
    } catch (error) {
      console.error('❌ Error deleting credit:', error);
      alert('Eroare la ștergerea credit-ului');
    }
  };

  const handleReorderCredits = async (newOrder) => {
    const reorderedCredits = newOrder.map((credit, index) => ({
      ...credit,
      rank: index
    }));

    try {
      await axios.put(`${API_URL}/productions/${productionId}/credits/reorder`, {
        credits: reorderedCredits.map(c => ({ id: c.id, rank: c.rank }))
      });
      
      setCredits(reorderedCredits);
    } catch (error) {
      console.error('❌ Error reordering credits:', error);
      alert('Eroare la reordonarea credit-urilor');
    }
  };

  // ============= ROLES (DISTRIBUȚIE) =============

  const loadRoles = async () => {
    if (!productionId) return;
    
    setLoadingRoles(true);
    try {
      const response = await axios.get(`${API_URL}/productions/${productionId}/roles`);
      if (response.data.success) {
        setRoles(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error loading roles:', error);
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleAddRole = async () => {
    if (!productionId) {
      alert('Salvați mai întâi producția pentru a adăuga distribuția.');
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/productions/${productionId}/roles`, {
        person_id: null,
        role_name: ''
      });
      
      if (response.data.success) {
        setRoles([...roles, response.data.data]);
      }
    } catch (error) {
      console.error('❌ Error adding role:', error);
      alert('Eroare la adăugarea rolului');
    }
  };

  const handleUpdateRole = async (roleId, updates) => {
    try {
      const response = await axios.put(
        `${API_URL}/productions/${productionId}/roles/${roleId}`,
        updates
      );
      
      if (response.data.success) {
        setRoles(roles.map(r => r.id === roleId ? response.data.data : r));
      }
    } catch (error) {
      console.error('❌ Error updating role:', error);
      alert('Eroare la actualizarea rolului');
    }
  };

  const handleDeleteRole = async (roleId) => {
    if (!window.confirm('Sigur doriți să ștergeți acest rol?')) return;

    try {
      await axios.delete(`${API_URL}/productions/${productionId}/roles/${roleId}`);
      setRoles(roles.filter(r => r.id !== roleId));
    } catch (error) {
      console.error('❌ Error deleting role:', error);
      alert('Eroare la ștergerea rolului');
    }
  };

  const handleReorderRoles = async (newOrder) => {
    const reorderedRoles = newOrder.map((role, index) => ({
      ...role,
      rank: index
    }));

    try {
      await axios.put(`${API_URL}/productions/${productionId}/roles/reorder`, {
        roles: reorderedRoles.map(r => ({ id: r.id, rank: r.rank }))
      });
      
      setRoles(reorderedRoles);
    } catch (error) {
      console.error('❌ Error reordering roles:', error);
      alert('Eroare la reordonarea rolurilor');
    }
  };

  // ============= QUICK ADD MODALS =============

  const handleOpenPersonModal = (callback) => {
    setPersonModalCallback(() => callback);
    setShowPersonModal(true);
  };

  const handlePersonCreated = (newPerson) => {
    setShowPersonModal(false);
    if (personModalCallback) {
      personModalCallback(newPerson);
      setPersonModalCallback(null);
    }
  };

  const handleOpenInstitutionModal = (callback) => {
    setInstitutionModalCallback(() => callback);
    setShowInstitutionModal(true);
  };

  const handleInstitutionCreated = (newInstitution) => {
    setShowInstitutionModal(false);
    if (institutionModalCallback) {
      institutionModalCallback(newInstitution);
      setInstitutionModalCallback(null);
    }
  };
  return (
    <>
      <div className="h-full">
        <div className="space-y-6 bg-gray-50 rounded-lg p-4">
          
          {/* ============= PRESTAȚII (CREDITS) SECTION ============= */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">
                Prestații (Echipa creativă)
              </h3>
              {!readOnlyMode && productionId && (
                <button
                  type="button"
                  onClick={handleAddCredit}
                  className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                >
                  + Adaugă credit
                </button>
              )}
            </div>

            {!productionId && (
              <div className="text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 p-3 rounded">
                ⚠️ Salvați producția mai întâi pentru a adăuga echipa creativă.
              </div>
            )}

            {loadingCredits ? (
              <div className="text-center py-4 text-gray-500">
                Se încarcă...
              </div>
            ) : credits.length === 0 ? (
              <div className="text-center py-4 text-gray-400">
                {productionId ? 'Nu există credite adăugate.' : 'Salvați producția pentru a adăuga credite.'}
              </div>
            ) : (
              <div className="space-y-2">
                {credits.map((credit, index) => (
                  <TeamCreditRow
                    key={credit.id}
                    credit={credit}
                    index={index}
                    onUpdate={handleUpdateCredit}
                    onDelete={handleDeleteCredit}
                    onOpenPersonModal={handleOpenPersonModal}
                    onOpenInstitutionModal={handleOpenInstitutionModal}
                    readOnly={readOnlyMode}
                    textSizeOverride={textSizeOverride}
                    labelSizeOverride={labelSizeOverride}
                  />
                ))}
              </div>
            )}
          </div>

          {/* ============= DISTRIBUȚIE (ROLES) SECTION ============= */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">
                Distribuție (Actori și roluri)
              </h3>
              {!readOnlyMode && productionId && (
                <button
                  type="button"
                  onClick={handleAddRole}
                  className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                >
                  + Adaugă rol
                </button>
              )}
            </div>

            {!productionId && (
              <div className="text-sm text-yellow-700 bg-yellow-50 border border-yellow-200 p-3 rounded">
                ⚠️ Salvați producția mai întâi pentru a adăuga distribuția.
              </div>
            )}

            {loadingRoles ? (
              <div className="text-center py-4 text-gray-500">
                Se încarcă...
              </div>
            ) : roles.length === 0 ? (
              <div className="text-center py-4 text-gray-400">
                {productionId ? 'Nu există roluri adăugate.' : 'Salvați producția pentru a adăuga roluri.'}
              </div>
            ) : (
              <div className="space-y-2">
                {roles.map((role, index) => (
                  <TeamRoleRow
                    key={role.id}
                    role={role}
                    index={index}
                    onUpdate={handleUpdateRole}
                    onDelete={handleDeleteRole}
                    onOpenPersonModal={handleOpenPersonModal}
                    readOnly={readOnlyMode}
                    textSizeOverride={textSizeOverride}
                    labelSizeOverride={labelSizeOverride}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Quick Add Person Modal */}
      {showPersonModal && (
        <Modal
          open={showPersonModal}
          onClose={() => setShowPersonModal(false)}
          title="Adaugă persoană nouă"
          maxWidth="max-w-2xl"
          zIndex="z-[60]"
          isSecondary={true}
        >
          <QuickAddPerson
            onSuccess={handlePersonCreated}
            onCancel={() => setShowPersonModal(false)}
          />
        </Modal>
      )}

      {/* Quick Add Institution Modal */}
      {showInstitutionModal && (
        <Modal
          open={showInstitutionModal}
          onClose={() => setShowInstitutionModal(false)}
          title="Adaugă instituție/companie nouă"
          maxWidth="max-w-2xl"
          zIndex="z-[60]"
          isSecondary={true}
        >
          <QuickAddInstitution
            onSuccess={handleInstitutionCreated}
            onCancel={() => setShowInstitutionModal(false)}
          />
        </Modal>
      )}
    </>
  );
};

export default ProductionTeamTab;
