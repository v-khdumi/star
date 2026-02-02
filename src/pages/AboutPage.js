import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';

const AboutPage = () => {
  const { isAdmin, canManageContent } = useAuth();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date default pentru prima încărcare
  const defaultContent = `
<div class="about-page">
  <h1>Direcția Patrimoniului Digital</h1>
  
  <p>Principala misiune a Direcției Patrimoniu Digital fost de a cerceta, dezvolta și aplica tehnologiile informatice și de comunicare în domeniul patrimoniului cultural, pentru cunoașterea, protejarea și punerea lui în valoare.</p>

  <p>Direcția Patrimoniu Digital (inițial cIMeC – Institutul de Memorie Culturală) a fost fondat în martie 1978 ca centru de informatică culturală (Centrul de Calcul al CCS) pentru realizarea și gestionarea bazelor de date ale patrimoniului cultural din România.</p>

  <p>Direcția funcționează de la 1 iulie 2011 în cadrul Institutului Național al Patrimoniului (INP), instituție publică în subordinea Ministerului Culturii, ca Direcția Patrimoniu Digital.</p>

  <h2>REPERE CRONOLOGICE</h2>
  
  <p>În decursul timpului, la CIMEC s-a constituit un colectiv profesional specializat în documentare și informatică culturală, format din specialiști în documentare de patrimoniu (arheologi, bibliologi, istorici, istorici de artă, etnografi); informaticieni (ingineri de sistem, programatori, administratori de baze de date); informaticieni-asistenți specializați în procesare de date. Alături de aceștia, s-a constituit cu timpul un corp de colaboratori, specialiști în diverse domenii de patrimoniu cultural.</p>

  <ul>
    <li><strong>1978</strong> – înființat la 15 martie 1978 ca Oficiu de Calcul în subordinea Muzeului Național de Istorie, având drept obiectiv implementarea informatizării evidenței naționale a patrimoniului cultural;</li>
    <li><strong>1981</strong> – devine Centru de Calcul pentru Cultură, în subordinea Consiliului Culturii, mai ales pentru documentarea informatizată a patrimoniului cultural;</li>
    <li><strong>1982</strong> – începe implementarea Sistemului informatic pentru evidența patrimoniului cultural mobil (SI-PCN) și a Sistemului pentru evidența repertoriului teatral din România (STAR);</li>
    <li><strong>1990-1991</strong> – devine Centrul de Informatică, Memorie și Sinteză Culturală (CIMEC), instituție publică extrabugetară cu personalitate juridică, subordonată direct Ministerului Culturii;</li>
    <li><strong>1996</strong> – inaugurează situl Web al patrimoniului cultural din România, www.cimec.ro (peste 1.5 milioane de vizitatori pe an);</li>
    <li><strong>1998</strong> – își schimbă denumirea în Institutul de Memorie Culturală, păstrându-și abrevierea CIMEC, deja consacrată în țară și străinătate;</li>
    <li><strong>2008</strong> – aniversează 30 de ani de la înființare;</li>
    <li><strong>2009-2010</strong> – este reorganizat ca filială cu personalitate juridică și venituri proprii în subordinea Centrul de Pregătire Profesională în Cultură (CPPC);</li>
    <li><strong>2011</strong> – este absorbit ca direcție în cadrului Institutului Național al Patrimoniului (INP).</li>
  </ul>

  <h2>ACTIVITĂȚI SPECIFICE</h2>
  
  <ul>
    <li>Colectează, prelucrează, stochează și difuzează informații privind patrimoniul cultural mobil și imobil, repertoriul teatral, instituțiile culturale, precum și persoane, referințe bibliografice și activități din domeniul culturii;</li>
    <li>Administrează bazele naționale de date de patrimoniu, Repertoriul Arheologic Național și alte fonduri de informații culturale informatizate de interes național;</li>
    <li>Dezvoltă instrumente de lucru pentru evidența colecțiilor de patrimoniu (instrucțiuni de descriere a obiectelor, standarde de date, tezaure de termeni, fișiere de autoritate, programe etc.); editează o gama largă de publicații în format clasic și digital;</li>
    <li>Asigură asistență informatică și de specialitate pentru muzee, biblioteci și alte instituții culturale, servicii documentare și informatice;</li>
    <li>Coordonează proiecte de documentare a patrimoniului cultural și participă la diverse proiecte europene și regionale;</li>
    <li>Este agregator național pentru Biblioteca digitală europeană EUROPEANA.</li>
  </ul>

  <h2>RESURSE DIGITALE</h2>
  
  <p>Direcția Patrimoniu Digital deține și administrează principalele resurse informaționale pe suport informatic pentru patrimoniul cultural românesc. Dintre acestea:</p>

  <h3>Patrimoniu mobil:</h3>
  <ul>
    <li>Baza națională de date a patrimoniului cultural mobil susceptibil de clasare (SI-PCN)</li>
    <li>Bunuri culturale mobile clasate în Patrimoniul Cultural Național</li>
    <li>Catalogul național colectiv al cărții vechi românești</li>
    <li>Catalogul incunabulelor</li>
  </ul>

  <h3>Patrimoniu imobil:</h3>
  <ul>
    <li>Monumente etnografice în muzeele în aer liber</li>
    <li>Lăcașuri de cult din România</li>
    <li>Repertoriul Arheologic Național (RAN)</li>
  </ul>

  <h3>Resurse de referinţă:</h3>
  <ul>
    <li>Baza de date a Muzeelor și Colecțiilor</li>
    <li>Baza de date a specialiștilor și experților în domeniile patrimoniului cultural național</li>
    <li>Bibliografia de referință a cărții vechi</li>
    <li>Tezaure de termeni</li>
    <li>Rapoarte de cercetare arheologică (1983-2017)</li>
    <li>Repertoriul teatral din România (1944-prezent)</li>
  </ul>

  <h3>Fonduri documentare:</h3>
  <ul>
    <li>Arhiva digitală a manuscriselor, fotografiilor istorice și cărții vechi</li>
    <li>Arhiva digitală de imagini a patrimoniului cultural național</li>
    <li>Fișierul central al patrimoniului cultural mobil și fototeca</li>
    <li>Arhiva dosarelor de bunuri culturale clasate</li>
  </ul>
</div>
  `.trim();  const loadAboutContent = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/about');
      
      if (response.data.success) {
        setContent(response.data.content || defaultContent);
      } else {
        // Dacă nu există conținut, folosim cel default
        setContent(defaultContent);
      }
    } catch (error) {
      console.error('Error loading about content:', error);
      // Folosim conținutul default în caz de eroare
      setContent(defaultContent);
      if (error.response?.status !== 404) {
        setError('Eroare la încărcarea conținutului');
      }
    } finally {
      setLoading(false);
    }
  }, [defaultContent]);

  useEffect(() => {    loadAboutContent();
  }, [loadAboutContent]);

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Despre noi', to: '/about' }
  ];

  if (loading) {
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Despre noi" 
        subtitle="Informații despre organizația noastră"
        icon="fas fa-info-circle"
        breadcrumbs={breadcrumbs}
      >
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Se încarcă...</p>
        </div>
      </StandardPageLayout>
    );  }
  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Despre noi" 
      subtitle="Informații despre organizația noastră"
      icon="fas fa-info-circle"
      breadcrumbs={breadcrumbs}
      fullWidth={true}
    >      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">
        {/* Admin/Editor Notice */}
        {canManageContent() && (
          <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-200">
            <i className="fas fa-info-circle mr-2 text-blue-600"></i>
            {isAdmin() 
              ? 'Ca administrator, poți edita această pagină din Admin Panel → Content Management → Despre noi'
              : 'Ca editor, poți edita această pagină din Admin Panel → Content Management → Despre noi'}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center text-red-700">
              <i className="fas fa-exclamation-circle mr-2"></i>
              <span>{error}</span>
            </div>
          </div>
        )}        {/* Content - Container foarte larg pentru desktop */}
        <StandardCard>
          <div 
            className="w-full max-w-none about-content"
            dangerouslySetInnerHTML={{ __html: content }}
          />
          <style>{`
            .about-content h1 {
              font-size: 2rem !important;
              font-weight: bold !important;
              color: #111827 !important;
              margin-bottom: 1.5rem !important;
              border-bottom: 1px solid #e5e7eb !important;
              padding-bottom: 1rem !important;
            }
            .about-content h2 {
              font-size: 1.5rem !important;
              font-weight: bold !important;
              color: #1e40af !important;
              margin-top: 2rem !important;
              margin-bottom: 1rem !important;
            }
            .about-content h3 {
              font-size: 1.25rem !important;
              font-weight: 600 !important;
              color: #1d4ed8 !important;
              margin-top: 1.5rem !important;
              margin-bottom: 0.75rem !important;
            }
            .about-content p {
              margin-bottom: 1rem !important;
              line-height: 1.7 !important;
              color: #374151 !important;
              font-size: 16px !important;
            }
            .about-content ul {
              margin: 1rem 0 !important;
              padding-left: 1.5rem !important;
            }
            .about-content li {
              margin: 0.5rem 0 !important;
              line-height: 1.6 !important;
              color: #374151 !important;
            }
            .about-content strong {
              font-weight: 600 !important;
              color: #111827 !important;
            }
            .about-content a {
              color: #2563eb !important;
              text-decoration: underline !important;
            }
            .about-content a:hover {
              color: #1d4ed8 !important;
            }
          `}</style>
        </StandardCard>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>© 2024 STAR - Spectacole Teatru Archive Romania</p>
        </div>
      </div>
    </StandardPageLayout>
  );
};

export default AboutPage;
