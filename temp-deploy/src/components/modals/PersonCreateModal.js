import React, { useState } from 'react';
import StandardButton from '../common/StandardButton';
import FormInput from '../form/FormInput';
import AutoResizeTextarea from '../form/AutoResizeTextarea';
import apiAdapter from '../../services/apiAdapter';

const PersonCreateModal = ({ 
  isOpen = false, 
  onClose = () => {}, 
  onPersonCreated = () => {},
  initialData = {}
}) => {
  const [formData, setFormData] = useState({
    firstName: initialData.firstName || '',
    lastName: initialData.lastName || '',
    otherNames: initialData.otherNames || '',
    profession: initialData.profession || '',
    qualification: initialData.qualification || '',
    biography: '',
    nationality: 'România',
    sex: '',
    birth_date: '',
    death_date: '',
    birth_place: '',
    death_place: '',
    birth_year: '',
    death_year: '',
    image_url: '',
    wikipedia_url: '',
    imdb_url: '',
    cinemagia_url: '',
    achievements: '',
    education: '',
    career_highlights: '',
    ...initialData
  });
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setError('Numele și prenumele sunt obligatorii');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // Prepare person data with all available fields
      const personData = {
        // Basic info
        first_name: formData.firstName.trim(),
        last_name: formData.lastName.trim(),
        other_names: formData.otherNames.trim(),
        qualification: formData.qualification.trim(),
        profession: formData.profession.trim(),
        nationality: formData.nationality.trim(),
        sex: formData.sex,
        // Birth/Death info
        birth_date: formData.birth_date || null,
        death_date: formData.death_date || null,
        birth_place: formData.birth_place.trim(),
        death_place: formData.death_place.trim(),
        birth_year: formData.birth_year ? parseInt(formData.birth_year) : null,
        death_year: formData.death_year ? parseInt(formData.death_year) : null,
        // Content fields
        biography: formData.biography.trim(),
        education: formData.education.trim(),
        achievements: formData.achievements.trim(),
        career_highlights: formData.career_highlights.trim(),
        // External links
        image_url: formData.image_url.trim(),
        wikipedia_url: formData.wikipedia_url.trim(),
        imdb_url: formData.imdb_url.trim(),
        cinemagia_url: formData.cinemagia_url.trim(),
        // System fields
        is_active: true,
        actor: false,
        // Legacy fields for compatibility
        dates: formData.birth_year || formData.death_year ? 
               `${formData.birth_year || '?'} - ${formData.death_year || '?'}` : ''
      };

      console.log('Creating person with data:', personData);

      const response = await apiAdapter.createPerson(personData);

      if (response.success && response.data) {
        console.log('Person created successfully:', response.data);
        onPersonCreated(response.data);
        handleClose();
      } else {
        throw new Error(response.message || 'Eroare necunoscută');
      }
    } catch (error) {
      console.error('Error creating person:', error);
      setError(error.message || 'Eroare la crearea persoanei');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (!saving) {
      // Reset form data
      setFormData({
        firstName: '',
        lastName: '',
        otherNames: '',
        profession: '',
        qualification: '',
        biography: '',
        nationality: 'România',
        sex: '',
        birth_date: '',
        death_date: '',
        birth_place: '',
        death_place: '',
        birth_year: '',
        death_year: '',
        image_url: '',
        wikipedia_url: '',
        imdb_url: '',
        cinemagia_url: '',
        achievements: '',
        education: '',
        career_highlights: ''
      });
      setError(null);
      onClose();
    }
  };
  const handleCancel = () => {
    if (!saving) {
      handleClose();
    }
  };

  if (!isOpen) return null;  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-3 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <i className="fas fa-user-plus text-indigo-500 mr-2 text-sm"></i>
              Adaugă persoană nouă
            </h2>
            <button
              onClick={handleCancel}
              className="text-gray-400 hover:text-gray-600 focus:outline-none"
              disabled={saving}
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>          {/* Error message */}
          {error && (
            <div className="mb-3 p-2 rounded-md text-xs bg-red-100 text-red-700 border border-red-200">
              <i className="fas fa-exclamation-circle mr-2"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">            {/* Name fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormInput
                label="Prenume *"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                required
                placeholder="Introduceți prenumele"
              />
              <FormInput
                label="Nume de familie *"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                required
                placeholder="Introduceți numele de familie"
              />
              <FormInput
                label="Alte nume"
                name="otherNames"
                value={formData.otherNames}
                onChange={handleInputChange}
                placeholder="Pseudonim, nume de scenă"
              />
            </div>            {/* Professional info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormInput
                label="Profesie"
                name="profession"
                value={formData.profession}
                onChange={handleInputChange}
                placeholder="ex: Actor, Regizor, Dramaturg"
              />
              <FormInput
                label="Calificare"
                name="qualification"
                value={formData.qualification}
                onChange={handleInputChange}
                placeholder="ex: Artist emerit, Doctor în arte"
              />
            </div>            {/* Personal details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormInput
                label="Naționalitate"
                name="nationality"
                value={formData.nationality}
                onChange={handleInputChange}
                placeholder="ex: România, Francia, Italia"
              />              <FormInput
                label="Sex"
                name="sex"
                type="select"
                value={formData.sex}
                onChange={handleInputChange}
                options={[
                  { value: "M", label: "Masculin" },
                  { value: "F", label: "Feminin" }
                ]}
                placeholder="Selectează..."
              />
            </div>            {/* Birth/Death info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <FormInput
                  label="Data nașterii"
                  name="birth_date"
                  type="date"
                  value={formData.birth_date}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <FormInput
                  label="Data decesului"
                  name="death_date"
                  type="date"
                  value={formData.death_date}
                  onChange={handleInputChange}
                />
              </div>
            </div>            {/* Places */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormInput
                label="Locul nașterii"
                name="birth_place"
                value={formData.birth_place}
                onChange={handleInputChange}
                placeholder="Oraș, țară"
              />
              <FormInput
                label="Locul decesului"
                name="death_place"
                value={formData.death_place}
                onChange={handleInputChange}
                placeholder="Oraș, țară"
              />
            </div>

            {/* Image URL */}
            <FormInput
              label="URL imagine"
              name="image_url"
              type="url"
              value={formData.image_url}
              onChange={handleInputChange}
              placeholder="https://example.com/imagine.jpg"
            />            {/* External links */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormInput
                label="Wikipedia URL"
                name="wikipedia_url"
                type="url"
                value={formData.wikipedia_url}
                onChange={handleInputChange}
                placeholder="https://ro.wikipedia.org/wiki/..."
              />
              <FormInput
                label="IMDb URL"
                name="imdb_url"
                type="url"
                value={formData.imdb_url}
                onChange={handleInputChange}
                placeholder="https://www.imdb.com/name/..."
              />
              <FormInput
                label="Cinemagia URL"
                name="cinemagia_url"
                type="url"
                value={formData.cinemagia_url}
                onChange={handleInputChange}
                placeholder="https://www.cinemagia.ro/actor/..."
              />
            </div>

            {/* Professional info */}
            <div>              <label className="block text-xs font-medium text-gray-700 mb-1">
                Educație
              </label>
              <AutoResizeTextarea
                name="education"
                value={formData.education}
                onChange={handleInputChange}
                placeholder="Informații despre educația și formarea profesională..."
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                rows={2}
                maxRows={3}
              />
            </div>

            <div>              <label className="block text-xs font-medium text-gray-700 mb-1">
                Realizări și premii
              </label>
              <AutoResizeTextarea
                name="achievements"
                value={formData.achievements}
                onChange={handleInputChange}
                placeholder="Premii, distincții, realizări importante..."
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                rows={2}
                maxRows={3}
              />
            </div>

            <div>              <label className="block text-xs font-medium text-gray-700 mb-1">
                Momente importante din carieră
              </label>
              <AutoResizeTextarea
                name="career_highlights"
                value={formData.career_highlights}
                onChange={handleInputChange}
                placeholder="Roluri importante, spectacole notabile, colaborări semnificative..."
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                rows={2}
                maxRows={3}
              />
            </div>            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Biografie
              </label>
              <AutoResizeTextarea
                name="biography"
                value={formData.biography}
                onChange={handleInputChange}
                placeholder="O descriere detaliată a persoanei și activității sale..."
                className="w-full border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                maxRows={6}
                autoResize={true}
              />
            </div>            {/* Action buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
              <StandardButton
                type="button"
                onClick={handleCancel}
                variant="secondary"
                disabled={saving}
              >
                Anulează
              </StandardButton>
              <StandardButton
                type="submit"
                variant="primary"
                disabled={saving}
                icon={saving ? "fas fa-spinner fa-spin" : "fas fa-plus"}
              >
                {saving ? 'Se salvează...' : 'Creează persoana'}
              </StandardButton>
            </div>
          </form>          {/* Help text */}
          <div className="mt-3 p-2 bg-blue-50 rounded-lg">
            <div className="flex items-start">
              <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5 text-xs"></i>
              <div className="text-xs text-blue-700">
                <p className="font-medium mb-1">Sfaturi pentru completarea formularului:</p>
                <ul className="text-xs space-y-0.5">
                  <li>• Completează măcar prenumele și numele de familie</li>
                  <li>• Profesia ajută la identificarea rapidă a persoanei</li>
                  <li>• Biografia poate fi completată și ulterior</li>
                  <li>• Persoana creată va fi automat adăugată la spectacol</li>
                </ul>
              </div>
            </div></div>
        </div>
      </div>
    </div>
  );
};

export default PersonCreateModal;
