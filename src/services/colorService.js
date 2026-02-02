import apiClient from './apiClient';

// Culorile implicite pentru elementele UI ale aplicației
export const DEFAULT_UI_COLORS = {
  // Header
  headerBackground: {
    label: 'Fundal Header',
    description: 'Culoarea de fundal a header-ului principal',
    value: '#FFFFFF',
    category: 'header'
  },
  headerText: {
    label: 'Text Header',
    description: 'Culoarea textului din header',
    value: '#1F2937',
    category: 'header'
  },
  headerBorder: {
    label: 'Border Header',
    description: 'Culoarea liniei de sub header',
    value: '#E5E7EB',
    category: 'header'
  },

  // Sidebar / Meniu Admin
  sidebarBackground: {
    label: 'Fundal Meniu Lateral',
    description: 'Culoarea de fundal a meniului din admin',
    value: '#FFFFFF',
    category: 'sidebar'
  },
  sidebarText: {
    label: 'Text Meniu',
    description: 'Culoarea textului din meniul lateral',
    value: '#4B5563',
    category: 'sidebar'
  },
  sidebarActiveBackground: {
    label: 'Fundal Element Activ Meniu',
    description: 'Culoarea de fundal pentru elementul de meniu activ',
    value: '#EEF2FF',
    category: 'sidebar'
  },
  sidebarActiveText: {
    label: 'Text Element Activ Meniu',
    description: 'Culoarea textului pentru elementul de meniu activ',
    value: '#4F46E5',
    category: 'sidebar'
  },
  sidebarHoverBackground: {
    label: 'Fundal Hover Meniu',
    description: 'Culoarea de fundal când treci cu mouse-ul peste element',
    value: '#F9FAFB',
    category: 'sidebar'
  },

  // Pagină / Fundal General
  pageBackground: {
    label: 'Fundal Pagină',
    description: 'Culoarea de fundal principală a paginilor',
    value: '#F9FAFB',
    category: 'page'
  },
  contentBackground: {
    label: 'Fundal Conținut',
    description: 'Culoarea de fundal a zonei de conținut',
    value: '#FFFFFF',
    category: 'page'
  },

  // Carduri
  cardBackground: {
    label: 'Fundal Carduri',
    description: 'Culoarea de fundal a cardurilor',
    value: '#FFFFFF',
    category: 'cards'
  },
  cardBorder: {
    label: 'Border Carduri',
    description: 'Culoarea marginii cardurilor',
    value: '#E5E7EB',
    category: 'cards'
  },
  cardHeaderBackground: {
    label: 'Fundal Header Card',
    description: 'Culoarea de fundal a header-ului cardurilor',
    value: '#F9FAFB',
    category: 'cards'
  },
  cardShadow: {
    label: 'Umbră Carduri',
    description: 'Culoarea umbrei cardurilor',
    value: 'rgba(0, 0, 0, 0.05)',
    category: 'cards'
  },

  // Butoane
  buttonPrimaryBackground: {
    label: 'Fundal Buton Principal',
    description: 'Culoarea de fundal pentru butoanele principale',
    value: '#4F46E5',
    category: 'buttons'
  },
  buttonPrimaryText: {
    label: 'Text Buton Principal',
    description: 'Culoarea textului pentru butoanele principale',
    value: '#FFFFFF',
    category: 'buttons'
  },
  buttonPrimaryHover: {
    label: 'Hover Buton Principal',
    description: 'Culoarea de fundal la hover pentru butoane principale',
    value: '#4338CA',
    category: 'buttons'
  },
  buttonSecondaryBackground: {
    label: 'Fundal Buton Secundar',
    description: 'Culoarea de fundal pentru butoanele secundare',
    value: '#E5E7EB',
    category: 'buttons'
  },
  buttonSecondaryText: {
    label: 'Text Buton Secundar',
    description: 'Culoarea textului pentru butoanele secundare',
    value: '#374151',
    category: 'buttons'
  },
  buttonDangerBackground: {
    label: 'Fundal Buton Pericol',
    description: 'Culoarea de fundal pentru butoanele de ștergere/pericol',
    value: '#EF4444',
    category: 'buttons'
  },
  buttonSuccessBackground: {
    label: 'Fundal Buton Succes',
    description: 'Culoarea de fundal pentru butoanele de succes',
    value: '#10B981',
    category: 'buttons'
  },

  // Texte
  textPrimary: {
    label: 'Text Principal',
    description: 'Culoarea textului principal în pagini',
    value: '#111827',
    category: 'text'
  },
  textSecondary: {
    label: 'Text Secundar',
    description: 'Culoarea textului secundar/descrieri',
    value: '#6B7280',
    category: 'text'
  },
  textMuted: {
    label: 'Text Estompat',
    description: 'Culoarea textului estompat/placeholder',
    value: '#9CA3AF',
    category: 'text'
  },
  textLink: {
    label: 'Link-uri',
    description: 'Culoarea link-urilor',
    value: '#4F46E5',
    category: 'text'
  },
  textLinkHover: {
    label: 'Link-uri Hover',
    description: 'Culoarea link-urilor la hover',
    value: '#4338CA',
    category: 'text'
  },

  // Footer
  footerBackground: {
    label: 'Fundal Footer',
    description: 'Culoarea de fundal a footer-ului',
    value: '#1F2937',
    category: 'footer'
  },
  footerText: {
    label: 'Text Footer',
    description: 'Culoarea textului din footer',
    value: '#D1D5DB',
    category: 'footer'
  },
  footerLink: {
    label: 'Link-uri Footer',
    description: 'Culoarea link-urilor din footer',
    value: '#9CA3AF',
    category: 'footer'
  },

  // Formulare
  inputBackground: {
    label: 'Fundal Input-uri',
    description: 'Culoarea de fundal a câmpurilor de formular',
    value: '#FFFFFF',
    category: 'forms'
  },
  inputBorder: {
    label: 'Border Input-uri',
    description: 'Culoarea marginii câmpurilor de formular',
    value: '#D1D5DB',
    category: 'forms'
  },
  inputFocusBorder: {
    label: 'Border Input Focus',
    description: 'Culoarea marginii la focus pentru câmpuri',
    value: '#4F46E5',
    category: 'forms'
  },
  inputText: {
    label: 'Text Input-uri',
    description: 'Culoarea textului în câmpuri de formular',
    value: '#111827',
    category: 'forms'
  },

  // Tabele
  tableHeaderBackground: {
    label: 'Fundal Header Tabel',
    description: 'Culoarea de fundal a header-ului tabelelor',
    value: '#F9FAFB',
    category: 'tables'
  },
  tableRowHover: {
    label: 'Hover Rând Tabel',
    description: 'Culoarea de fundal la hover pe rânduri',
    value: '#F3F4F6',
    category: 'tables'
  },
  tableBorder: {
    label: 'Border Tabel',
    description: 'Culoarea marginilor tabelului',
    value: '#E5E7EB',
    category: 'tables'
  },

  // Alerte și Notificări
  alertSuccessBackground: {
    label: 'Fundal Alertă Succes',
    description: 'Culoarea de fundal pentru alerte de succes',
    value: '#ECFDF5',
    category: 'alerts'
  },
  alertSuccessText: {
    label: 'Text Alertă Succes',
    description: 'Culoarea textului pentru alerte de succes',
    value: '#065F46',
    category: 'alerts'
  },
  alertErrorBackground: {
    label: 'Fundal Alertă Eroare',
    description: 'Culoarea de fundal pentru alerte de eroare',
    value: '#FEF2F2',
    category: 'alerts'
  },
  alertErrorText: {
    label: 'Text Alertă Eroare',
    description: 'Culoarea textului pentru alerte de eroare',
    value: '#991B1B',
    category: 'alerts'
  },
  alertWarningBackground: {
    label: 'Fundal Alertă Avertizare',
    description: 'Culoarea de fundal pentru alerte de avertizare',
    value: '#FFFBEB',
    category: 'alerts'
  },
  alertWarningText: {
    label: 'Text Alertă Avertizare',
    description: 'Culoarea textului pentru alerte de avertizare',
    value: '#92400E',
    category: 'alerts'
  },
  alertInfoBackground: {
    label: 'Fundal Alertă Info',
    description: 'Culoarea de fundal pentru alerte informative',
    value: '#EFF6FF',
    category: 'alerts'
  },
  alertInfoText: {
    label: 'Text Alertă Info',
    description: 'Culoarea textului pentru alerte informative',
    value: '#1E40AF',
    category: 'alerts'
  }
};

// Categoriile pentru organizare în UI
export const UI_CATEGORIES = {
  header: { label: 'Header', icon: 'fa-window-maximize', order: 1 },
  sidebar: { label: 'Meniu Lateral', icon: 'fa-bars', order: 2 },
  page: { label: 'Pagină / Fundal', icon: 'fa-file', order: 3 },
  cards: { label: 'Carduri', icon: 'fa-square', order: 4 },
  buttons: { label: 'Butoane', icon: 'fa-hand-pointer', order: 5 },
  text: { label: 'Texte', icon: 'fa-font', order: 6 },
  footer: { label: 'Footer', icon: 'fa-window-minimize', order: 7 },
  forms: { label: 'Formulare', icon: 'fa-edit', order: 8 },
  tables: { label: 'Tabele', icon: 'fa-table', order: 9 },
  alerts: { label: 'Alerte', icon: 'fa-bell', order: 10 }
};

// Teme predefinite
export const COLOR_THEMES = {
  default: {
    name: 'Implicit (Albastru Indigo)',
    description: 'Tema implicită cu tonuri de albastru',
    preview: ['#4F46E5', '#FFFFFF', '#F9FAFB']
  },
  ocean: {
    name: 'Ocean (Turcoaz)',
    description: 'Tonuri de turcoaz și cyan',
    preview: ['#0891B2', '#FFFFFF', '#ECFEFF'],
    overrides: {
      buttonPrimaryBackground: '#0891B2',
      buttonPrimaryHover: '#0E7490',
      sidebarActiveBackground: '#ECFEFF',
      sidebarActiveText: '#0891B2',
      textLink: '#0891B2',
      textLinkHover: '#0E7490',
      inputFocusBorder: '#0891B2'
    }
  },
  forest: {
    name: 'Forest (Verde)',
    description: 'Tonuri de verde natural',
    preview: ['#059669', '#FFFFFF', '#ECFDF5'],
    overrides: {
      buttonPrimaryBackground: '#059669',
      buttonPrimaryHover: '#047857',
      sidebarActiveBackground: '#ECFDF5',
      sidebarActiveText: '#059669',
      textLink: '#059669',
      textLinkHover: '#047857',
      inputFocusBorder: '#059669'
    }
  },
  sunset: {
    name: 'Sunset (Portocaliu)',
    description: 'Tonuri calde de portocaliu',
    preview: ['#EA580C', '#FFFFFF', '#FFF7ED'],
    overrides: {
      buttonPrimaryBackground: '#EA580C',
      buttonPrimaryHover: '#C2410C',
      sidebarActiveBackground: '#FFF7ED',
      sidebarActiveText: '#EA580C',
      textLink: '#EA580C',
      textLinkHover: '#C2410C',
      inputFocusBorder: '#EA580C'
    }
  },
  royal: {
    name: 'Royal (Violet)',
    description: 'Tonuri elegante de violet',
    preview: ['#7C3AED', '#FFFFFF', '#F5F3FF'],
    overrides: {
      buttonPrimaryBackground: '#7C3AED',
      buttonPrimaryHover: '#6D28D9',
      sidebarActiveBackground: '#F5F3FF',
      sidebarActiveText: '#7C3AED',
      textLink: '#7C3AED',
      textLinkHover: '#6D28D9',
      inputFocusBorder: '#7C3AED'
    }
  },
  rose: {
    name: 'Rose (Roz)',
    description: 'Tonuri feminine de roz',
    preview: ['#DB2777', '#FFFFFF', '#FDF2F8'],
    overrides: {
      buttonPrimaryBackground: '#DB2777',
      buttonPrimaryHover: '#BE185D',
      sidebarActiveBackground: '#FDF2F8',
      sidebarActiveText: '#DB2777',
      textLink: '#DB2777',
      textLinkHover: '#BE185D',
      inputFocusBorder: '#DB2777'
    }
  },
  dark: {
    name: 'Dark Mode',
    description: 'Temă întunecată pentru confort vizual',
    preview: ['#6366F1', '#1F2937', '#111827'],
    overrides: {
      headerBackground: '#1F2937',
      headerText: '#F9FAFB',
      headerBorder: '#374151',
      sidebarBackground: '#111827',
      sidebarText: '#D1D5DB',
      sidebarActiveBackground: '#374151',
      sidebarActiveText: '#818CF8',
      sidebarHoverBackground: '#1F2937',
      pageBackground: '#111827',
      contentBackground: '#1F2937',
      cardBackground: '#1F2937',
      cardBorder: '#374151',
      cardHeaderBackground: '#111827',
      textPrimary: '#F9FAFB',
      textSecondary: '#D1D5DB',
      textMuted: '#9CA3AF',
      textLink: '#818CF8',
      textLinkHover: '#A5B4FC',
      inputBackground: '#374151',
      inputBorder: '#4B5563',
      inputText: '#F9FAFB',
      tableHeaderBackground: '#111827',
      tableRowHover: '#374151',
      tableBorder: '#374151',
      buttonPrimaryBackground: '#6366F1',
      buttonPrimaryHover: '#4F46E5',
      buttonSecondaryBackground: '#374151',
      buttonSecondaryText: '#D1D5DB'
    }
  }
};

class ColorService {
  constructor() {
    this.colors = null;
    this.initialized = false;
  }
  // Obține culorile salvate sau cele implicite
  // Folosește endpoint-ul public care nu necesită autentificare
  async getColors() {
    try {
      if (!this.initialized) {
        console.log('🎨 [colorService] Fetching colors from public endpoint...');
        // Folosim endpoint-ul public pentru culori - nu necesită autentificare
        const response = await apiClient.get('/public/colors');
        console.log('🎨 [colorService] Response:', response.data?.success, response.data?.colors ? 'has colors' : 'no colors');
        
        if (response.data?.success && response.data.colors && Object.keys(response.data.colors).length > 0) {
          this.colors = response.data.colors;
          console.log('✅ [colorService] Using saved colors from database');
        } else {
          this.colors = this.getDefaultColors();
          console.log('ℹ️ [colorService] No saved colors, using defaults');
        }
        this.initialized = true;
      }
      return this.colors;
    } catch (error) {
      console.warn('⚠️ [colorService] Error fetching colors, using defaults:', error.message);
      this.colors = this.getDefaultColors();
      this.initialized = true;
      return this.colors;
    }
  }

  // Returnează culorile implicite
  getDefaultColors() {
    const colors = {};
    Object.entries(DEFAULT_UI_COLORS).forEach(([key, config]) => {
      colors[key] = config.value;
    });
    return colors;
  }
  // Salvează culorile pe server
  async saveColors(colors) {
    try {
      console.log('🎨 [colorService] Saving colors to server...', Object.keys(colors).length, 'properties');
      const response = await apiClient.put('/admin/colors', { colors });
      if (response.data?.success) {
        this.colors = colors;
        this.initialized = true; // Keep cache valid with new colors
        this.applyColorsToDOM(colors);
        console.log('✅ [colorService] Colors saved and applied successfully');
        return { success: true };
      }
      throw new Error(response.data?.error || 'Failed to save colors');
    } catch (error) {
      console.error('❌ [colorService] Error saving colors:', error);
      throw error;
    }
  }

  // Resetează culorile la valorile implicite
  async resetColors() {
    const defaultColors = this.getDefaultColors();
    return await this.saveColors(defaultColors);
  }

  // Aplică o temă predefinită
  applyTheme(themeKey) {
    const theme = COLOR_THEMES[themeKey];
    if (!theme) return this.getDefaultColors();

    const newColors = this.getDefaultColors();
    if (theme.overrides) {
      Object.entries(theme.overrides).forEach(([key, value]) => {
        newColors[key] = value;
      });
    }
    return newColors;
  }
  // Aplică culorile în DOM folosind CSS variables
  applyColorsToDOM(colors) {
    if (!colors || typeof colors !== 'object') {
      console.warn('⚠️ [colorService] applyColorsToDOM: Invalid colors object');
      return;
    }
    
    const root = document.documentElement;
    let appliedCount = 0;
    
    Object.entries(colors).forEach(([key, value]) => {
      if (value) {
        // Convertește camelCase la kebab-case pentru CSS
        const cssVar = `--ui-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
        root.style.setProperty(cssVar, value);
        appliedCount++;
      }
    });

    console.log(`🎨 [colorService] Applied ${appliedCount} UI colors to DOM`);
  }

  // Inițializează culorile la încărcarea aplicației
  async initializeColors() {
    const colors = await this.getColors();
    this.applyColorsToDOM(colors);
    return colors;
  }

  // Invalidează cache-ul
  invalidateCache() {
    this.colors = null;
    this.initialized = false;
  }
}

const colorService = new ColorService();
export default colorService;

// Export și vechile constante pentru compatibilitate
export const DEFAULT_COLORS = DEFAULT_UI_COLORS;
export const COLOR_PRESETS = COLOR_THEMES;
