import React from 'react';
import { Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';

const NotFoundPage = () => {
  console.log('🚨 NotFoundPage - component loaded:', {
    currentPath: window.location.pathname,
    currentUrl: window.location.href,
    referrer: document.referrer,
    timestamp: new Date().toISOString()
  });

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: '404 - Pagina nu a fost găsită', to: null },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Pagina nu a fost găsită" 
      subtitle="Ne pare rău, pagina solicitată nu există"
      icon="fas fa-exclamation-triangle"
      breadcrumbs={breadcrumbs}
    >
      <div className="max-w-2xl mx-auto text-center">
        <StandardCard>
          <div className="py-12">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-exclamation-triangle text-red-500 text-4xl"></i>
            </div>
            <h1 className="text-6xl font-bold text-gray-800 mb-4">404</h1>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">Pagina nu a fost găsită</h2>
            <p className="text-gray-600 mb-8">
              Ne pare rău, dar pagina pe care o căutați nu există sau a fost mutată.
            </p>
            <div className="space-y-4">
              <Link to="/">
                <StandardButton variant="primary" size="lg">
                  <i className="fas fa-home mr-2"></i>
                  Înapoi la pagina principală
                </StandardButton>
              </Link>
              <div className="text-sm text-gray-500">
                sau folosiți meniul de navigare pentru a explora site-ul
              </div>
            </div>
          </div>
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default NotFoundPage;
