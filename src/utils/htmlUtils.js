/**
 * HTML and text utility functions
 */

/**
 * Clean and decode HTML entities from text
 * Handles Romanian specific entities like &acirc;, &icirc;, &bdquo;, etc.
 * @param {string} text - The text containing HTML entities
 * @returns {string} - Clean decoded text
 */
export function cleanText(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let decodedText = text;
  
  // Handle specific Romanian entities manually first
  const romanianEntities = {
    '&acirc;': 'â',
    '&Acirc;': 'Â',
    '&icirc;': 'î',
    '&Icirc;': 'Î',
    '&scedil;': 'ş',
    '&Scedil;': 'Ş',
    '&tcedil;': 'ţ',
    '&Tcedil;': 'Ţ',
    '&bdquo;': '„',
    '&ldquo;': '"',
    '&rdquo;': '"',
    '&lsquo;': "'",
    '&rsquo;': "'",
    '&hellip;': '…',
    '&ndash;': '–',
    '&mdash;': '—',
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#8221;': '"',
    '&#8220;': '"',
    '&#8222;': '„',
    '&#8230;': '…',
    '&#8211;': '–',
    '&#8212;': '—',
    '&#160;': ' '
  };

  // Replace entities - escape special regex characters
  Object.entries(romanianEntities).forEach(([entity, char]) => {
    const escapedEntity = entity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    decodedText = decodedText.replace(new RegExp(escapedEntity, 'g'), char);
  });

  // Create a temporary DOM element to decode remaining HTML entities
  try {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = decodedText;
    decodedText = tempDiv.textContent || tempDiv.innerText || '';
  } catch (e) {
    // Fallback if DOM is not available
    console.warn('DOM not available for HTML entity decoding:', e);
  }
  
  // Clean up any remaining HTML tags
  decodedText = decodedText.replace(/<[^>]*>/g, '');

  // Clean up extra whitespace
  decodedText = decodedText.replace(/\s+/g, ' ').trim();
  
  return decodedText;
}

/**
 * Truncate text to a specified length
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length
 * @param {string} suffix - Suffix to add (default '...')
 * @returns {string} - Truncated text
 */
export function truncateText(text, maxLength = 100, suffix = '...') {
  if (!text || text.length <= maxLength) {
    return text || '';
  }
  
  return text.substring(0, maxLength).trim() + suffix;
}

/**
 * Remove HTML tags from text
 * @param {string} html - HTML string
 * @returns {string} - Text without HTML tags
 */
export function stripHtml(html) {
  if (!html || typeof html !== 'string') {
    return '';
  }
  
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  return tempDiv.textContent || tempDiv.innerText || '';
}

/**
 * Convert line breaks to HTML <br> tags
 * @param {string} text - Text with line breaks
 * @returns {string} - Text with HTML line breaks
 */
export function nl2br(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  return text.replace(/\n/g, '<br>');
}

/**
 * Sanitize text for safe display
 * @param {string} text - Text to sanitize
 * @returns {string} - Sanitized text
 */
export function sanitizeText(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  // Basic sanitization - remove script tags and dangerous content
  return text
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}
