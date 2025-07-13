import React from 'react';
import FormInput from '../form/FormInput';

const ProductionExternalLinksTab = ({ formData = {}, handleChange = () => {}, errors = {} }) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
          <i className="fas fa-link text-gray-500"></i>
          Linkuri externe
        </h3>
      
      <div className="grid grid-cols-3 md:grid-cols-3 gap-1 md:gap-1">
        <FormInput
          label="Wikipedia"
          name="wikipedia_url"
          value={formData.wikipedia_url}
          onChange={handleChange}
          error={errors.wikipedia_url}
          placeholder="https://ro.wikipedia.org/wiki/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="Website oficial"
          name="website_url"
          value={formData.website_url}
          onChange={handleChange}
          error={errors.website_url}
          placeholder="https://www.teatru.ro/spectacol"
          type="url"
          compact={true}
        />

        <FormInput
          label="Facebook"
          name="facebook_url"
          value={formData.facebook_url}
          onChange={handleChange}
          error={errors.facebook_url}
          placeholder="https://www.facebook.com/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="Instagram"
          name="instagram_url"
          value={formData.instagram_url}
          onChange={handleChange}
          error={errors.instagram_url}
          placeholder="https://www.instagram.com/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="YouTube"
          name="youtube_url"
          value={formData.youtube_url}
          onChange={handleChange}
          error={errors.youtube_url}
          placeholder="https://www.youtube.com/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="Link bilete"
          name="ticket_url"
          value={formData.ticket_url}
          onChange={handleChange}
          error={errors.ticket_url}
          placeholder="https://bilete.ro/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="IMDb"
          name="imdb_url"
          value={formData.imdb_url}
          onChange={handleChange}
          error={errors.imdb_url}
          placeholder="https://www.imdb.com/title/..."
          type="url"
          compact={true}
        />

        <FormInput
          label="Cinemagia"
          name="cinemagia_url"
          value={formData.cinemagia_url}
          onChange={handleChange}
          error={errors.cinemagia_url}
          placeholder="https://www.cinemagia.ro/filme/..."
          type="url"
          compact={true}
        />
      </div>

      <div className="w-full pt-3 border-t border-gray-200">
        <FormInput
          label="Alte linkuri (unul pe linie)"
          name="other_urls"
          type="textarea"
          value={formData.other_urls}
          onChange={handleChange}
          error={errors.other_urls}
          placeholder="https://example.com/review1&#10;https://example.com/article2"
          className="w-full"
          textareaRows={3}
          autoResize={true}
          compact={true}        />
      </div>
    </div>
    </div>
  );
};

export default ProductionExternalLinksTab;
