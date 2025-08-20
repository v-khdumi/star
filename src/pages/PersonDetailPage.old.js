import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import { cleanText } from '../utils/htmlUtils';
import SocialShareButtons from '../components/common/SocialShareButtons';

const PersonDetailPage = () => {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPersonDetails = async () => {
      try {
        setLoading(true);
        
        // Fetch person details
        const personResponse = await apiClient.get(`/persons/${id}`);
        if (personResponse.data && personResponse.data.data) {
          setPerson(personResponse.data.data);
        } else {
          setError('Persoana nu a fost găsită.');
        }

        // Fetch related works
        try {
          const worksResponse = await apiClient.get(`/persons/${id}/works`);
          if (worksResponse.data && worksResponse.data.success) {
            setRelatedWorks(worksResponse.data.works || []);
          }
        } catch (worksError) {
          console.warn('Could not load related works:', worksError);
        }

        // Fetch related productions
        try {
          const productionsResponse = await apiClient.get(`/persons/${id}/productions`);
          if (productionsResponse.data && productionsResponse.data.success) {
            setRelatedProductions(productionsResponse.data.productions || []);
          }
        } catch (productionsError) {
          console.warn('Could not load related productions:', productionsError);
        }

      } catch (err) {
        console.error('Error fetching person details:', err);
        setError('A apărut o eroare la încărcarea detaliilor persoanei.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPersonDetails();
    }
  }, [id]);

  if (loading) {
    return (
      <StandardPageLayout title="Se încarcă...">
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </StandardPageLayout>
    );
  }

  if (error) {
    return (
      <StandardPageLayout title="Eroare">
        <StandardAlert type="error" message={error} />
      </StandardPageLayout>
    );
  }

  if (!person) {
    return (
      <StandardPageLayout title="Persoana nu a fost găsită">
        <StandardAlert type="error" message="Persoana solicitată nu a fost găsită." />
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      title={`${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană'}
      subtitle="Detalii persoană"
      breadcrumbs={[
        { label: 'Acasă', to: '/' },
        { label: 'Persoane', to: '/persoane' },
        { label: `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană', to: '#' }
      ]}
    >
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Main Person Info */}
        <StandardCard>
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-8">
              {/* Person Image */}
              <div className="lg:w-1/3">
                <div className="aspect-w-3 aspect-h-4 max-w-sm mx-auto">                  <img
                    src={person.image_url || person.image || '/images/profile-placeholder.jpg'}
                    alt={`${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană'}
                    className="w-full h-full object-cover rounded-lg shadow-lg"
                    onError={(e) => {
                      e.currentTarget.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                </div>
              </div>

              {/* Person Details */}
              <div className="lg:w-2/3 space-y-6">                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {`${person.first_name || ''} ${person.last_name || ''}`.trim()}
                  </h1>                  {person.dates && (
                    <p className="text-lg text-gray-600">
                      {person.dates}
                    </p>
                  )}
                  {person.qualifier && (
                    <p className="text-lg text-gray-600">
                      {person.qualifier}
                    </p>
                  )}
                  {person.nationality && (
                    <p className="text-lg text-gray-600">
                      Naționalitate: {person.nationality}
                    </p>
                  )}
                  {person.birth_place && (
                    <p className="text-lg text-gray-600">
                      Locul nașterii: {person.birth_place}
                    </p>
                  )}
                  {person.death_place && (
                    <p className="text-lg text-gray-600">
                      Locul decesului: {person.death_place}
                    </p>
                  )}
                </div>

                {person.biography && (
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-3">
                      Biografie
                    </h3>
                    <div
                      className="prose max-w-none text-gray-700"
                      dangerouslySetInnerHTML={{
                        __html: cleanText(person.biography)
                      }}
                    />
                  </div>
                )}

                {/* Social Share */}                <div className="pt-4 border-t border-gray-200">
                  <SocialShareButtons
                    url={typeof window !== 'undefined' ? window.location.href : ''}
                    title={`${person.first_name || ''} ${person.last_name || ''}`.trim() + ' - Detalii persoană'}
                    description={person.biography ? cleanText(person.biography).substring(0, 200) + '...' : ''}
                  />
                </div>
              </div>
            </div>
          </div>
        </StandardCard>

        {/* Related Works */}
        {relatedWorks.length > 0 && (
          <StandardCard>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Lucrări asociate ({relatedWorks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedWorks.map((work) => (
                  <Link
                    key={work.id}
                    to={`/lucrari/${work.id}`}
                    className="group block p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all duration-200"
                  >
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                      {work.title}
                    </h3>
                    {work.premiere_date && (
                      <p className="text-sm text-gray-500 mt-1">
                        Premiera: {new Date(work.premiere_date).toLocaleDateString('ro-RO')}
                      </p>
                    )}
                    {work.genre && (
                      <p className="text-sm text-gray-600 mt-2">
                        Gen: {work.genre}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </StandardCard>
        )}

        {/* Related Productions */}
        {relatedProductions.length > 0 && (
          <StandardCard>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Spectacole asociate ({relatedProductions.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedProductions.map((production) => (
                  <Link
                    key={production.id}
                    to={`/spectacole/${production.id}`}
                    className="group block p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all duration-200"
                  >
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors duration-200">
                      {production.title}
                    </h3>
                    {production.premiere_date && (
                      <p className="text-sm text-gray-500 mt-1">
                        Premiera: {new Date(production.premiere_date).toLocaleDateString('ro-RO')}
                      </p>
                    )}
                    {production.theatre && (
                      <p className="text-sm text-gray-600 mt-2">
                        Teatru: {production.theatre}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </StandardCard>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default PersonDetailPage;