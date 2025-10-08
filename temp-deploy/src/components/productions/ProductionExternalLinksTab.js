import React from 'react';
import FormInput from '../form/FormInput';

const ProductionExternalLinksTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {},
  textSizeOverride,
  labelSizeOverride
}) => {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        <div className="grid grid-cols-3 md:grid-cols-3 gap-1 md:gap-1">
        <FormInput
          label="Wikipedia"
          name="wikipedia_url"
          value={formData.wikipedia_url}
          onChange={handleChange}
          error={errors.wikipedia_url}
          placeholder="https://ro.wikipedia.org/wiki/..."
          type="url"
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          compact={true}
        />        <FormInput
          label="Instagram"
          name="instagram_url"
          value={formData.instagram_url}
          onChange={handleChange}
          error={errors.instagram_url}
          placeholder="https://www.instagram.com/..."
          type="url"
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          compact={true}
        />

        <FormInput
          label="Bibliotecă Digitală"
          name="digital_library_url"
          value={formData.digital_library_url}
          onChange={handleChange}
          error={errors.digital_library_url}
          placeholder="https://digital.lib.ro/..."
          type="url"
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          compact={true}
        />        <FormInput
          label="Cinemagia"
          name="cinemagia_url"
          value={formData.cinemagia_url}
          onChange={handleChange}
          error={errors.cinemagia_url}
          placeholder="https://www.cinemagia.ro/filme/..."
          type="url"
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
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
          textareaRows={6}
          maxRows={15}
          autoResize={true}
          textSizeOverride={textSizeOverride}
          labelSizeOverride={labelSizeOverride}
          compact={false}
        />
      </div>
    </div>
    </div>
  );
};

export default ProductionExternalLinksTab;
