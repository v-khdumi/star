/**
 * Service for handling external image URLs and providing fallbacks
 * for problematic domains
 */

class ExternalImageService {
  constructor() {
    // Known problematic domains that often fail to load
    this.problematicDomains = [
      'teatrulbulandra.ro',
      'orionbalet.ro',
      // Add other problematic domains as they're discovered
    ];

    // Default fallback images by type - using SVG data URLs for reliability
    this.fallbackImages = {
      person: this.generatePersonPlaceholder(),
      institution: this.generateInstitutionPlaceholder(),
      production: this.generateProductionPlaceholder(),
      work: this.generateWorkPlaceholder(),
      general: this.generatePersonPlaceholder()
    };

    // Default fallback icons by type
    this.fallbackIcons = {
      person: 'fas fa-user',
      institution: 'fas fa-building',
      production: 'fas fa-theater-masks',
      work: 'fas fa-book',
      general: 'fas fa-image'
    };
  }

  /**
   * Check if a domain is known to be problematic
   */
  isProblematicDomain(url) {
    if (!url) return false;
    
    try {
      const domain = new URL(url).hostname.toLowerCase();
      return this.problematicDomains.some(problematic => 
        domain.includes(problematic.toLowerCase())
      );
    } catch (e) {
      return false;
    }
  }

  /**
   * Get fallback image for a specific type
   */
  getFallbackImage(type = 'general') {
    return this.fallbackImages[type] || this.fallbackImages.general;
  }

  /**
   * Get fallback icon for a specific type
   */
  getFallbackIcon(type = 'general') {
    return this.fallbackIcons[type] || this.fallbackIcons.general;
  }

  /**
   * Process image URL and provide suggestions for fallbacks
   */
  processImageUrl(url, type = 'general') {
    if (!url) {
      return {
        src: this.getFallbackImage(type),
        isExternal: false,
        isProblematic: false,
        fallbackSrc: null,
        fallbackIcon: this.getFallbackIcon(type)
      };
    }

    const isExternal = url.startsWith('http');
    const isProblematic = this.isProblematicDomain(url);

    return {
      src: url,
      isExternal,
      isProblematic,
      fallbackSrc: isProblematic ? this.getFallbackImage(type) : null,
      fallbackIcon: this.getFallbackIcon(type)
    };
  }

  /**
   * Handle image error with logging
   */
  handleImageError(url, type = 'general', context = '') {
    const domain = url ? this.extractDomain(url) : 'unknown';
    
    console.warn(`🖼️ Image load failed: ${url}`, {
      domain,
      type,
      context,
      isProblematic: this.isProblematicDomain(url),
      timestamp: new Date().toISOString()
    });

    // Add domain to problematic list if it's external and we see repeated failures
    if (url && this.isExternalUrl(url) && !this.isProblematicDomain(url)) {
      console.info(`📝 Consider adding ${domain} to problematic domains list`);
    }
  }

  /**
   * Extract domain from URL safely
   */
  extractDomain(url) {
    try {
      return new URL(url).hostname;
    } catch (e) {
      return 'invalid-url';
    }
  }

  /**
   * Check if URL is external
   */
  isExternalUrl(url) {
    return url && url.startsWith('http');
  }

  /**
   * Get error message for failed images
   */
  getErrorMessage(url, type = 'general') {
    if (this.isProblematicDomain(url)) {
      return 'Imagine temporar indisponibila';
    }
    
    return {
      person: 'Fotografie indisponibila',
      institution: 'Logo indisponibil',
      production: 'Afis indisponibil',
      work: 'Coperta indisponibila',
      general: 'Imagine indisponibila'
    }[type] || 'Imagine indisponibila';
  }
  /**
   * Generate SVG placeholder for person
   */
  generatePersonPlaceholder() {
    const svg = `<svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <rect width="120" height="120" fill="#e5e7eb"/>
      <circle cx="60" cy="45" r="20" fill="#9ca3af"/>
      <path d="M60 70 C40 70, 25 80, 25 95 L95 95 C95 80, 80 70, 60 70 Z" fill="#9ca3af"/>
    </svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }
  /**
   * Generate SVG placeholder for institution
   */
  generateInstitutionPlaceholder() {
    const svg = `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f3f4f6"/>
      <rect x="50" y="60" width="100" height="80" fill="#d1d5db"/>
      <rect x="40" y="50" width="120" height="10" fill="#9ca3af"/>
      <rect x="65" y="75" width="15" height="40" fill="#9ca3af"/>
      <rect x="85" y="75" width="15" height="40" fill="#9ca3af"/>
      <rect x="105" y="75" width="15" height="40" fill="#9ca3af"/>
      <rect x="125" y="75" width="15" height="40" fill="#9ca3af"/>
      <text x="100" y="185" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">Institution</text>
    </svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }
  /**
   * Generate SVG placeholder for production
   */
  generateProductionPlaceholder() {
    const svg = `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f3f4f6"/>
      <path d="M50 80 Q100 60 150 80 Q150 120 100 140 Q50 120 50 80 Z" fill="#d1d5db"/>
      <path d="M50 120 Q100 100 150 120 Q150 160 100 180 Q50 160 50 120 Z" fill="#9ca3af"/>
      <circle cx="75" cy="90" r="8" fill="#6b7280"/>
      <circle cx="125" cy="90" r="8" fill="#6b7280"/>
      <path d="M85 110 Q100 120 115 110" stroke="#6b7280" stroke-width="2" fill="none"/>
      <text x="100" y="185" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">Production</text>
    </svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }
  /**
   * Generate SVG placeholder for work
   */
  generateWorkPlaceholder() {
    const svg = `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect width="200" height="200" fill="#f3f4f6"/>
      <rect x="60" y="40" width="80" height="120" fill="#d1d5db" rx="4"/>
      <rect x="60" y="40" width="80" height="15" fill="#9ca3af" rx="4"/>
      <line x1="70" y1="70" x2="130" y2="70" stroke="#9ca3af" stroke-width="2"/>
      <line x1="70" y1="85" x2="120" y2="85" stroke="#9ca3af" stroke-width="2"/>
      <line x1="70" y1="100" x2="125" y2="100" stroke="#9ca3af" stroke-width="2"/>
      <line x1="70" y1="115" x2="115" y2="115" stroke="#9ca3af" stroke-width="2"/>
      <text x="100" y="185" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">Work</text>
    </svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }
}

// Create and export singleton instance
const externalImageService = new ExternalImageService();

export default externalImageService;

// Named exports for convenience
export const {
  isProblematicDomain,
  getFallbackImage,
  getFallbackIcon,
  processImageUrl,
  handleImageError,
  getErrorMessage
} = externalImageService;
