import React from 'react';

const SocialShareButtons = ({ type, id, title, description = '' }) => {
  // Generate the profile URL based on type and id
  const getProfileUrl = () => {
    const baseUrl = window.location.origin;
    let path = '';
    
    switch (type) {
      case 'person':
        path = `/persoane/${id}`;
        break;
      case 'institution':
        path = `/institutii/${id}`;
        break;
      case 'production':
        path = `/spectacole/${id}`;
        break;
      case 'work':
        path = `/lucrari/${id}`;
        break;
      default:
        path = '/';
    }
    
    return `${baseUrl}${path}`;
  };

  // Social share functions
  const shareOnFacebook = () => {
    const url = getProfileUrl();
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  const shareOnX = () => {
    const url = getProfileUrl();
    const text = `Descoperă profilul: ${title}${description ? ` - ${description}` : ''}`;
    const shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  const shareOnLinkedIn = () => {
    const url = getProfileUrl();
    const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&summary=${encodeURIComponent(description)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  const shareOnWhatsApp = () => {
    const url = getProfileUrl();
    const text = `Descoperă profilul: ${title}${description ? ` - ${description}` : ''} ${url}`;
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
  };

  const copyToClipboard = async () => {
    const url = getProfileUrl();
    try {
      await navigator.clipboard.writeText(url);
      // Optionally show a toast notification here
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  };
  return (
    <div className="border-t border-gray-200 pt-3 mt-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 font-medium">Distribuie:</span>
        
        <div className="flex items-center space-x-2">
          {/* Facebook */}
          <button
            onClick={shareOnFacebook}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-600 rounded-full transition-all duration-200"
            title="Distribuie pe Facebook"
          >
            <i className="fab fa-facebook-f text-xs"></i>
          </button>

          {/* X (Twitter) */}
          <button
            onClick={shareOnX}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 rounded-full transition-all duration-200"
            title="Distribuie pe X"
          >
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </button>

          {/* LinkedIn */}
          <button
            onClick={shareOnLinkedIn}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-700 rounded-full transition-all duration-200"
            title="Distribuie pe LinkedIn"
          >
            <i className="fab fa-linkedin-in text-xs"></i>
          </button>

          {/* WhatsApp */}
          <button
            onClick={shareOnWhatsApp}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-green-100 text-gray-600 hover:text-green-600 rounded-full transition-all duration-200"
            title="Distribuie pe WhatsApp"
          >
            <i className="fab fa-whatsapp text-xs"></i>
          </button>

          {/* Copy Link */}
          <button
            onClick={copyToClipboard}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 rounded-full transition-all duration-200"
            title="Copiază link-ul"
          >
            <i className="fas fa-link text-xs"></i>
          </button>

          {/* Email */}
          <button
            onClick={() => {
              const url = getProfileUrl();
              const subject = `Profilul: ${title}`;
              const body = `Descoperă acest profil interesant: ${title}${description ? `\n\n${description}` : ''}\n\n${url}`;
              window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            }}
            className="w-7 h-7 flex items-center justify-center bg-gray-100 hover:bg-orange-100 text-gray-600 hover:text-orange-600 rounded-full transition-all duration-200"
            title="Trimite prin email"
          >
            <i className="fas fa-envelope text-xs"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SocialShareButtons;
