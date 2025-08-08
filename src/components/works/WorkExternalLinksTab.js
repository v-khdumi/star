import React from 'react';
import FormInput from '../form/FormInput';

const WorkExternalLinksTab = ({ 
  formData, 
  handleChange,
  textSizeOverride,
  labelSizeOverride
}) => {
  const formatUrl = (url, baseUrl) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${baseUrl}${url}`;
  };
  return (
    <div className="space-y-4 h-full">
      <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>          <FormInput
            label="Wikipedia"
            name="wikipedia_url"
            value={formData.wikipedia_url}
            onChange={handleChange}
            placeholder="https://ro.wikipedia.org/wiki/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />          {formData.wikipedia_url && (
            <a 
              href={formatUrl(formData.wikipedia_url, 'https://ro.wikipedia.org/wiki/')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 mt-1"
            >
              →
              Verifică link
            </a>
          )}
        </div>
        
        <div>          <FormInput
            label="Goodreads"
            name="goodreads_url"
            value={formData.goodreads_url}
            onChange={handleChange}
            placeholder="https://www.goodreads.com/book/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          {formData.goodreads_url && (
            <a 
              href={formatUrl(formData.goodreads_url, 'https://www.goodreads.com/')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 mt-1"
            >
              <i className="fas fa-external-link-alt text-xs"></i>
              Verifică link
            </a>
          )}
        </div>
        
        <div>          <FormInput
            label="Google Books"
            name="google_books_url"
            value={formData.google_books_url}
            onChange={handleChange}
            placeholder="https://books.google.com/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
        
        <div>          <FormInput
            label="Amazon"
            name="amazon_url"
            value={formData.amazon_url}
            onChange={handleChange}
            placeholder="https://www.amazon.com/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
        
        <div>          <FormInput
            label="JSTOR"
            name="jstor_url"
            value={formData.jstor_url}
            onChange={handleChange}
            placeholder="https://www.jstor.org/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
          <div>          <FormInput
            label="YouTube"
            name="youtube_url"
            value={formData.youtube_url}
            onChange={handleChange}
            placeholder="https://www.youtube.com/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        <div>          <FormInput
            label="Bibliotecă Digitală"
            name="digital_library_url"
            value={formData.digital_library_url}
            onChange={handleChange}
            placeholder="https://digital.lib.ro/..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>
      </div>
      
      <div className="pt-3 border-t border-gray-200">        <FormInput
          label="Alte linkuri (unul pe linie)"
          name="other_urls_text"
          type="textarea"
          value={formData.other_urls_text}
          onChange={handleChange}
          placeholder="https://example.com/article1&#10;https://example.com/article2"
          textareaRows={3}
          maxRows={10}
          autoResize={true}
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          compact={true}
        />
      </div>
    </div>
  );
};

export default WorkExternalLinksTab;