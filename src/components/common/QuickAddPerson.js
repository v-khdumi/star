// Quick-add person modal with minimal form fields

import React, { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';

const QuickAddPerson = ({ onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    birth_year: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'Prenumele este obligatoriu';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Numele este obligatoriu';
    }

    if (formData.birth_year && (
      isNaN(formData.birth_year) || 
      formData.birth_year < 1800 || 
      formData.birth_year > new Date().getFullYear()
    )) {
      newErrors.birth_year = 'Anul nașterii trebuie să fie între 1800 și anul curent';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await axios.post(`${API_URL}/persons/quick-add`, {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        birth_year: formData.birth_year ? parseInt(formData.birth_year) : null
      });

      if (response.data.success) {
        console.log('✅ Person created:', response.data.data);
        onSuccess(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error creating person:', error);
      alert('Eroare la crearea persoanei: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      
      {/* First Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Prenume <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          name="first_name"
          value={formData.first_name}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.first_name ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Ex: Ion"
          autoFocus
        />
        {errors.first_name && (
          <p className="mt-1 text-xs text-red-500">{errors.first_name}</p>
        )}
      </div>

      {/* Last Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nume <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          name="last_name"
          value={formData.last_name}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.last_name ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Ex: Popescu"
        />
        {errors.last_name && (
          <p className="mt-1 text-xs text-red-500">{errors.last_name}</p>
        )}
      </div>

      {/* Birth Year */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Anul nașterii (opțional)
        </label>
        <input
          type="number"
          name="birth_year"
          value={formData.birth_year}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.birth_year ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Ex: 1975"
          min="1800"
          max={new Date().getFullYear()}
        />
        {errors.birth_year && (
          <p className="mt-1 text-xs text-red-500">{errors.birth_year}</p>
        )}
      </div>

      {/* Info Message */}
      <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded">
        ℹ️ Puteți adăuga mai multe detalii despre această persoană ulterior, editând-o din lista de persoane.
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-2 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300 transition-colors"
          disabled={isSubmitting}
        >
          Anulează
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Se creează...' : 'Creează persoana'}
        </button>
      </div>

    </form>
  );
};

export default QuickAddPerson;
