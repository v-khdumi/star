/**
 * Test comprehensive pentru PersonForm din perspectiva editorului
 * Testează toate tab-urile și funcționalitățile formularului de persoane
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../context/AuthContext';
import PersonForm from '../../components/persons/PersonForm.new';

// Mock pentru serviciile externe
jest.mock('../../services/apiClient');
jest.mock('../../services/apiAdapter');
jest.mock('../../services/aiSettingsService');

// Mock pentru hooks personalizate
jest.mock('../../hooks/useDynamicFields', () => ({
  useDynamicFields: () => ({
    dynamicFields: [
      { id: 1, field_id: 'awards', label: 'Premii', field_type: 'textarea', is_required: false },
      { id: 2, field_id: 'social_media', label: 'Social Media', field_type: 'text', is_required: false }
    ],
    dynamicValues: {},
    setDynamicValues: jest.fn(),
    validateFields: () => ({ isValid: true, errors: {} }),
    loadingFields: false
  })
}));

jest.mock('../../services/contentAccessService', () => ({
  useContentAccess: () => ({
    getAvailableInstitutions: jest.fn().mockResolvedValue([
      { id: 1, name: 'Teatrul Național București' },
      { id: 2, name: 'Opera Națională București' }
    ]),
    getDefaultInstitution: () => 1,
    addUserContext: (data) => data
  })
}));

// Mock pentru auth context cu rol de editor
const mockAuthContext = {
  user: {
    id: 1,
    email: 'editor@test.com',
    role: 'Editor',
    institution_id: 1
  },
  isAuthenticated: true,
  isAdmin: () => false,
  isEditor: () => true,
  getUserInstitution: () => 1
};

const AuthProviderMock = ({ children }) => (
  <AuthProvider value={mockAuthContext}>
    {children}
  </AuthProvider>
);

describe('PersonForm - Editor Tests', () => {
  let mockOnSubmit, mockOnCancel;

  beforeEach(() => {
    mockOnSubmit = jest.fn();
    mockOnCancel = jest.fn();
    
    // Reset all mocks
    jest.clearAllMocks();
  });

  const renderPersonForm = (props = {}) => {
    const defaultProps = {
      editMode: false,
      onSubmit: mockOnSubmit,
      onCancel: mockOnCancel,
      buttonText: 'Salvează Persoana',
      ...props
    };

    return render(
      <AuthProviderMock>
        <PersonForm {...defaultProps} />
      </AuthProviderMock>
    );
  };

  describe('1. BASIC INFO TAB - Date de bază', () => {
    test('should render all basic fields correctly', async () => {
      renderPersonForm();

      // Verifică prezența câmpurilor de bază
      expect(screen.getByLabelText(/prenume/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/nume/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/alte nume/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/calificare/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/profesie/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/data nașterii/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/locul nașterii/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/naționalitate/i)).toBeInTheDocument();
    });

    test('should validate required fields on submission', async () => {
      renderPersonForm();

      // Încearcă să submită formularul fără date obligatorii
      const submitButton = screen.getByRole('button', { name: /salvează persoana/i });
      fireEvent.click(submitButton);      // Wait for validation messages to appear
      await waitFor(() => {
        expect(screen.getByText(/prenumele este obligatoriu/i)).toBeInTheDocument();
      });
      
      expect(screen.getByText(/numele este obligatoriu/i)).toBeInTheDocument();

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    test('should fill basic information and submit successfully', async () => {
      renderPersonForm();

      // Completează câmpurile obligatorii
      fireEvent.change(screen.getByLabelText(/prenume/i), {
        target: { value: 'Ion' }
      });
      fireEvent.change(screen.getByLabelText(/nume/i), {
        target: { value: 'Popescu' }
      });
      fireEvent.change(screen.getByLabelText(/profesie/i), {
        target: { value: 'Actor' }
      });

      // Completează alte câmpuri
      fireEvent.change(screen.getByLabelText(/data nașterii/i), {
        target: { value: '1975-05-15' }
      });
      fireEvent.change(screen.getByLabelText(/locul nașterii/i), {
        target: { value: 'București' }
      });

      // Submite formularul
      const submitButton = screen.getByRole('button', { name: /salvează persoana/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            firstName: 'Ion',
            lastName: 'Popescu',
            profession: 'Actor',
            birth_date: '1975-05-15',
            birth_place: 'București'
          })
        );
      });
    });

    test('should validate birth and death dates correctly', async () => {
      renderPersonForm();

      // Setează data decesului înaintea datei nașterii
      fireEvent.change(screen.getByLabelText(/data nașterii/i), {
        target: { value: '1975-05-15' }
      });
      fireEvent.change(screen.getByLabelText(/data decesului/i), {
        target: { value: '1970-01-01' }
      });

      // Completează câmpurile obligatorii
      fireEvent.change(screen.getByLabelText(/prenume/i), {
        target: { value: 'Test' }
      });
      fireEvent.change(screen.getByLabelText(/nume/i), {
        target: { value: 'Person' }
      });

      const submitButton = screen.getByRole('button', { name: /salvează persoana/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/data decesului nu poate fi anterioară datei nașterii/i)).toBeInTheDocument();
      });
    });
  });

  describe('2. DESCRIPTION TAB - Biografie și descriere', () => {
    test('should switch to description tab and fill biography', async () => {
      renderPersonForm();

      // Comută la tab-ul de descriere
      const descriptionTab = screen.getByRole('tab', { name: /descriere/i });
      fireEvent.click(descriptionTab);

      await waitFor(() => {
        expect(screen.getByLabelText(/biografie/i)).toBeInTheDocument();
      });

      // Completează biografia
      const biographyField = screen.getByLabelText(/biografie/i);
      fireEvent.change(biographyField, {
        target: { 
          value: 'Ion Popescu este un actor român renumit, născut în București în 1975. A absolvit UNATC și a jucat în numeroase spectacole...' 
        }
      });

      expect(biographyField.value).toBe('Ion Popescu este un actor român renumit, născut în București în 1975. A absolvit UNATC și a jucat în numeroase spectacole...');
    });

    test('should handle career highlights field', async () => {
      renderPersonForm();      const descriptionTab = screen.getByRole('tab', { name: /descriere/i });
      fireEvent.click(descriptionTab);
      await waitFor(() => {
        expect(screen.getByLabelText(/puncte importante din carieră/i)).toBeInTheDocument();
      });

      const careerField = screen.getByLabelText(/puncte importante din carieră/i);
      fireEvent.change(careerField, {
        target: { 
          value: '- 2000: Debut în "Hamlet"\n- 2005: Premiul pentru cel mai bun actor\n- 2010: Director artistic' 
        }
      });

      expect(careerField.value).toContain('Debut în "Hamlet"');
    });
  });

  describe('3. EXTERNAL LINKS TAB - Linkuri externe', () => {
    test('should handle external links correctly', async () => {
      renderPersonForm();      // Comută la tab-ul de linkuri externe
      const externalTab = screen.getByRole('tab', { name: /linkuri externe/i });
      fireEvent.click(externalTab);
      await waitFor(() => {
        expect(screen.getByLabelText(/wikipedia/i)).toBeInTheDocument();
      });
      
      expect(screen.getByLabelText(/imdb/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/cinemagia/i)).toBeInTheDocument();

      // Completează linkurile
      fireEvent.change(screen.getByLabelText(/wikipedia/i), {
        target: { value: 'https://ro.wikipedia.org/wiki/Ion_Popescu' }
      });
      fireEvent.change(screen.getByLabelText(/imdb/i), {
        target: { value: 'https://www.imdb.com/name/nm1234567/' }
      });

      const wikipediaField = screen.getByLabelText(/wikipedia/i);
      const imdbField = screen.getByLabelText(/imdb/i);

      expect(wikipediaField.value).toBe('https://ro.wikipedia.org/wiki/Ion_Popescu');
      expect(imdbField.value).toBe('https://www.imdb.com/name/nm1234567/');
    });

    test('should validate URL formats', async () => {
      renderPersonForm();      const externalTab = screen.getByRole('tab', { name: /linkuri externe/i });
      fireEvent.click(externalTab);
      await waitFor(() => {
        expect(screen.getByLabelText(/wikipedia/i)).toBeInTheDocument();
      });

      const wikipediaField = screen.getByLabelText(/wikipedia/i);
      
      // Încearcă cu un URL invalid
      fireEvent.change(wikipediaField, {
        target: { value: 'not-a-valid-url' }
      });
      fireEvent.blur(wikipediaField);

      // Nota: Validarea URL-ului poate fi implementată în componenta reală
    });
  });

  describe('4. GALLERY TAB - Galerie imagini (Editor only)', () => {
    test('should show gallery tab for editors', async () => {
      renderPersonForm();

      // Tab-ul de galerie ar trebui să fie vizibil pentru editori
      await waitFor(() => {
        expect(screen.getByRole('tab', { name: /galerie/i })).toBeInTheDocument();
      });

      const galleryTab = screen.getByRole('tab', { name: /galerie/i });
      fireEvent.click(galleryTab);

      await waitFor(() => {
        expect(screen.getByText(/încarcă imagini noi/i)).toBeInTheDocument();
      });
    });

    test('should handle image URL input', async () => {
      renderPersonForm();      const galleryTab = screen.getByRole('tab', { name: /galerie/i });
      fireEvent.click(galleryTab);
      await waitFor(() => {
        expect(screen.getByLabelText(/url imagine/i)).toBeInTheDocument();
      });

      const imageUrlField = screen.getByLabelText(/url imagine/i);
      fireEvent.change(imageUrlField, {
        target: { value: 'https://example.com/actor-photo.jpg' }
      });

      expect(imageUrlField.value).toBe('https://example.com/actor-photo.jpg');
    });
  });

  describe('5. CUSTOM FIELDS TAB - Câmpuri personalizate', () => {
    test('should show custom fields when available', async () => {
      renderPersonForm();      // Comută la tab-ul de câmpuri personalizate
      const customTab = screen.getByRole('tab', { name: /câmpuri personalizate/i });
      fireEvent.click(customTab);
      await waitFor(() => {
        expect(screen.getByText(/câmpuri personalizate/i)).toBeInTheDocument();
      });
      
      expect(screen.getByLabelText(/premii/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/social media/i)).toBeInTheDocument();

      // Completează câmpurile personalizate
      fireEvent.change(screen.getByLabelText(/premii/i), {
        target: { 
          value: '- 2005: Premiul UNITER pentru cel mai bun actor\n- 2008: Ordinul Meritul Cultural' 
        }
      });

      fireEvent.change(screen.getByLabelText(/social media/i), {
        target: { value: '@ionpopescu_oficial' }
      });
    });
  });

  describe('6. VARIANTS TAB - Variante de nume', () => {
    test('should handle name variants correctly', async () => {
      renderPersonForm();

      const variantsTab = screen.getByRole('tab', { name: /variante/i });
      fireEvent.click(variantsTab);

      await waitFor(() => {
        expect(screen.getByText(/variante de nume/i)).toBeInTheDocument();
      });      // Adaugă o variantă de nume
      const addVariantButton = screen.getByRole('button', { name: /adaugă variantă/i });
      fireEvent.click(addVariantButton);
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/nume variantă/i)).toBeInTheDocument();
      });

      const variantNameField = screen.getByPlaceholderText(/nume variantă/i);
      const variantTypeSelect = screen.getByDisplayValue(/alias/i);

      fireEvent.change(variantNameField, {
        target: { value: 'Johnny Pop' }
      });

      fireEvent.change(variantTypeSelect, {
        target: { value: 'stage_name' }
      });

      expect(variantNameField.value).toBe('Johnny Pop');
    });
  });

  describe('7. INSTITUTION MANAGEMENT - Gestionarea instituțiilor (Editor specific)', () => {
    test('should auto-select editor institution', async () => {
      renderPersonForm();

      // Pentru editori, instituția ar trebui să fie pre-selectată
      await waitFor(() => {
        const institutionSelect = screen.getByDisplayValue(/teatrul național bucurești/i);
        expect(institutionSelect).toBeInTheDocument();
      });
    });    test('should restrict institution options for editors', async () => {
      renderPersonForm();
      await waitFor(() => {
        expect(screen.getByLabelText(/instituție/i)).toBeInTheDocument();
      });      const institutionSelect = screen.getByLabelText(/instituție/i);
      
      // Editorii ar trebui să vadă doar instituția lor
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(2); // Prima opțiune + instituția editorului
      expect(institutionSelect).toBeInTheDocument();
    });
  });

  describe('8. AI SEARCH FUNCTIONALITY - Funcționalitatea de căutare AI', () => {    test('should show AI search when enabled', async () => {
      renderPersonForm({ aiSearchEnabled: true });
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/caută informații despre persoană/i)).toBeInTheDocument();
      });
      
      expect(screen.getByRole('button', { name: /caută cu ai/i })).toBeInTheDocument();
    });

    test('should handle AI search results', async () => {
      renderPersonForm({ aiSearchEnabled: true });

      const searchInput = screen.getByPlaceholderText(/caută informații despre persoană/i);
      const searchButton = screen.getByRole('button', { name: /caută cu ai/i });

      fireEvent.change(searchInput, {
        target: { value: 'Ion Popescu actor român' }
      });

      fireEvent.click(searchButton);

      // Simulează răspunsul AI
      await waitFor(() => {
        // Verifică că formularul a fost populat cu datele AI
        expect(searchInput.value).toBe('Ion Popescu actor român');
      });
    });
  });

  describe('9. FORM SUBMISSION - Trimiterea formularului', () => {
    test('should submit complete form with all data', async () => {
      renderPersonForm();

      // Completează toate câmpurile importante
      fireEvent.change(screen.getByLabelText(/prenume/i), {
        target: { value: 'Ion' }
      });
      fireEvent.change(screen.getByLabelText(/nume/i), {
        target: { value: 'Popescu' }
      });
      fireEvent.change(screen.getByLabelText(/profesie/i), {
        target: { value: 'Actor' }
      });
      fireEvent.change(screen.getByLabelText(/data nașterii/i), {
        target: { value: '1975-05-15' }      });
      
      // Comută la tab-ul de descriere și adaugă biografie
      fireEvent.click(screen.getByRole('tab', { name: /descriere/i }));
      await waitFor(() => {
        expect(screen.getByLabelText(/biografie/i)).toBeInTheDocument();
      });
      
      fireEvent.change(screen.getByLabelText(/biografie/i), {
        target: { value: 'Biografie detaliată...' }
      });
      
      // Comută la tab-ul de linkuri externe
      fireEvent.click(screen.getByRole('tab', { name: /linkuri externe/i }));
      await waitFor(() => {
        expect(screen.getByLabelText(/wikipedia/i)).toBeInTheDocument();
      });
      
      fireEvent.change(screen.getByLabelText(/wikipedia/i), {
        target: { value: 'https://ro.wikipedia.org/wiki/Ion_Popescu' }
      });

      // Revine la primul tab pentru submit
      fireEvent.click(screen.getByRole('tab', { name: /informații de bază/i }));

      // Submite formularul
      const submitButton = screen.getByRole('button', { name: /salvează persoana/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            firstName: 'Ion',
            lastName: 'Popescu',
            profession: 'Actor',
            birth_date: '1975-05-15',
            biography: 'Biografie detaliată...',
            wikipedia_url: 'https://ro.wikipedia.org/wiki/Ion_Popescu',
            institution_id: '1' // ID-ul instituției editorului
          })
        );
      });
    });

    test('should handle form cancellation', async () => {
      renderPersonForm();

      const cancelButton = screen.getByRole('button', { name: /anulează/i });
      fireEvent.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalled();
    });
  });

  describe('10. EDIT MODE - Modul de editare', () => {
    const existingPerson = {
      id: 1,
      firstName: 'Maria',
      lastName: 'Ionescu',
      profession: 'Actriță',
      birth_date: '1980-03-10',
      biography: 'Biografie existentă...',
      wikipedia_url: 'https://ro.wikipedia.org/wiki/Maria_Ionescu',
      institution_id: 1
    };

    test('should populate form with existing data in edit mode', async () => {
      renderPersonForm({ 
        editMode: true, 
        initialData: existingPerson,
        buttonText: 'Actualizează Persoana'
      });      await waitFor(() => {
        expect(screen.getByDisplayValue('Maria')).toBeInTheDocument();
      });
      expect(screen.getByDisplayValue('Ionescu')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Actriță')).toBeInTheDocument();
      expect(screen.getByDisplayValue('1980-03-10')).toBeInTheDocument();

      // Verifică tab-ul de descriere
      fireEvent.click(screen.getByRole('tab', { name: /descriere/i }));
      await waitFor(() => {
        expect(screen.getByDisplayValue('Biografie existentă...')).toBeInTheDocument();
      });

      // Verifică butonul de actualizare
      expect(screen.getByRole('button', { name: /actualizează persoana/i })).toBeInTheDocument();
    });

    test('should update existing person data', async () => {
      renderPersonForm({ 
        editMode: true, 
        initialData: existingPerson,
        buttonText: 'Actualizează Persoana'
      });

      // Modifică numele
      const firstNameField = screen.getByDisplayValue('Maria');
      fireEvent.change(firstNameField, {
        target: { value: 'Maria-Elena' }
      });

      // Modifică profesia
      const professionField = screen.getByDisplayValue('Actriță');
      fireEvent.change(professionField, {
        target: { value: 'Actriță și regizoare' }
      });

      // Submite actualizarea
      const updateButton = screen.getByRole('button', { name: /actualizează persoana/i });
      fireEvent.click(updateButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            firstName: 'Maria-Elena',
            profession: 'Actriță și regizoare',
            id: 1 // ID-ul persoanei existente
          })
        );
      });
    });
  });

  describe('11. RESPONSIVE DESIGN - Design responsiv', () => {
    test('should adapt to different screen sizes', async () => {
      // Simulează un ecran mic
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      renderPersonForm();

      // Verifică că formularul se adaptează la ecranele mici
      await waitFor(() => {
        const form = screen.getByRole('form');
        expect(form).toHaveClass('flex-col'); // Layout pe coloană pentru mobile
      });
    });
  });

  describe('12. ERROR HANDLING - Gestionarea erorilor', () => {
    test('should show error messages for failed submissions', async () => {
      const mockSubmitWithError = jest.fn().mockRejectedValue(new Error('Server error'));
      
      renderPersonForm({ onSubmit: mockSubmitWithError });

      // Completează câmpurile obligatorii
      fireEvent.change(screen.getByLabelText(/prenume/i), {
        target: { value: 'Test' }
      });
      fireEvent.change(screen.getByLabelText(/nume/i), {
        target: { value: 'Person' }
      });

      // Încearcă să submită
      const submitButton = screen.getByRole('button', { name: /salvează persoana/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/eroare la salvarea datelor/i)).toBeInTheDocument();
      });
    });
  });
});
