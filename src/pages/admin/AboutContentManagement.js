import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton, StandardAlert } from '../../components/common';
import apiClient from '../../services/apiClient';

const AboutContentManagement = () => {
  const { isAdmin } = useAuth();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const textareaRef = useRef(null);

  // Date default pentru prima încărcare
  const defaultContent = `<div class="about-page">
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
</div>`;

  useEffect(() => {
    loadContent();
  }, []);

  // Redirect dacă nu este admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }

  const loadContent = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await apiClient.get('/admin/about-content');
      
      if (response.data.success) {
        setContent(response.data.content || defaultContent);
      } else {
        setContent(defaultContent);
      }
    } catch (error) {
      console.error('Error loading about content:', error);
      setContent(defaultContent);
      if (error.response?.status !== 404) {
        setError('Eroare la încărcarea conținutului');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const response = await apiClient.put('/admin/about-content', {
        content: content.trim()
      });

      if (response.data.success) {
        setSuccess('Conținutul paginii "Despre noi" a fost salvat cu succes!');
      } else {
        setError(response.data.error || 'Eroare la salvarea conținutului');
      }
    } catch (error) {
      console.error('Error saving about content:', error);
      setError(error.response?.data?.error || 'Eroare la salvarea conținutului');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Ești sigur că vrei să resetezi conținutul la versiunea implicită? Modificările nesalvate vor fi pierdute.')) {
      setContent(defaultContent);
      setError('');
      setSuccess('');
    }
  };

  const insertHtmlTag = (tag) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    
    let newText;
    switch (tag) {
      case 'h2':
        newText = `<h2>${selectedText || 'Titlu'}</h2>`;
        break;
      case 'h3':
        newText = `<h3>${selectedText || 'Subtitlu'}</h3>`;
        break;
      case 'p':
        newText = `<p>${selectedText || 'Paragraf nou'}</p>`;
        break;
      case 'strong':
        newText = `<strong>${selectedText || 'text bold'}</strong>`;
        break;
      case 'ul':
        newText = `<ul>\n  <li>${selectedText || 'element listă'}</li>\n</ul>`;
        break;
      case 'li':
        newText = `<li>${selectedText || 'element listă'}</li>`;
        break;
      default:
        return;
    }

    const newContent = content.substring(0, start) + newText + content.substring(end);
    setContent(newContent);

    // Restore focus și cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + newText.length, start + newText.length);
    }, 0);
  };

  return (
    <AdminLayout 
      title="Gestionare pagină Despre noi" 
      subtitle="Editează conținutul paginii Despre noi"
    >
      <div className="space-y-6">
        {/* Alerts */}
        {error && (
          <StandardAlert type="error" message={error} onClose={() => setError('')} />
        )}
        {success && (
          <StandardAlert type="success" message={success} onClose={() => setSuccess('')} />
        )}        {/* Toolbar */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Editor HTML</h3>
              
              <div className="flex-1"></div>
              
              <StandardButton
                variant={previewMode ? "secondary" : "primary"}
                onClick={() => setPreviewMode(!previewMode)}
                size="sm"
                className="w-full sm:w-auto"
              >
                <i className={`fas ${previewMode ? 'fa-edit' : 'fa-eye'} mr-2`}></i>
                {previewMode ? 'Editor' : 'Preview'}
              </StandardButton>
            </div>

            {!previewMode && (
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 mb-4 p-3 bg-gray-50 rounded-lg">
                <button
                  onClick={() => insertHtmlTag('h2')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Inserează titlu H2"
                >
                  H2
                </button>
                <button
                  onClick={() => insertHtmlTag('h3')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Inserează subtitlu H3"
                >
                  H3
                </button>
                <button
                  onClick={() => insertHtmlTag('p')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Inserează paragraf"
                >
                  P
                </button>
                <button
                  onClick={() => insertHtmlTag('strong')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Text bold"
                >
                  <strong>B</strong>
                </button>
                <button
                  onClick={() => insertHtmlTag('ul')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Inserează listă"
                >
                  UL
                </button>
                <button
                  onClick={() => insertHtmlTag('li')}
                  className="px-2 sm:px-3 py-1 bg-white border border-gray-300 rounded text-xs sm:text-sm hover:bg-gray-50"
                  title="Inserează element listă"
                >
                  LI
                </button>
              </div>
            )}
          </div>
        </StandardCard>        {/* Editor/Preview */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            {previewMode ? (
              <div className="min-h-96 border border-gray-200 rounded-lg p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Preview</h3>
                <div 
                  className="prose prose-sm sm:prose-lg max-w-none
                             prose-headings:text-gray-900 prose-headings:font-bold
                             prose-h1:text-2xl sm:prose-h1:text-3xl prose-h1:mb-4 sm:prose-h1:mb-6
                             prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:mt-6 sm:prose-h2:mt-8 prose-h2:mb-3 sm:prose-h2:mb-4 prose-h2:text-blue-800
                             prose-h3:text-lg sm:prose-h3:text-xl prose-h3:mt-4 sm:prose-h3:mt-6 prose-h3:mb-2 sm:prose-h3:mb-3 prose-h3:text-blue-700
                             prose-p:text-gray-700 prose-p:leading-relaxed prose-p:mb-3 sm:prose-p:mb-4
                             prose-ul:my-3 sm:prose-ul:my-4 prose-li:my-1 sm:prose-li:my-2 prose-li:text-gray-700
                             prose-strong:text-gray-900 prose-strong:font-semibold"
                  dangerouslySetInnerHTML={{ __html: content }}
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Conținut HTML
                </label>
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Introdu conținutul HTML pentru pagina Despre noi..."
                  className="w-full h-64 sm:h-96 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs sm:text-sm"
                  disabled={loading || saving}
                />
                <div className="mt-2 text-xs text-gray-500">
                  Poți folosi HTML basic: &lt;h2&gt;, &lt;h3&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;ul&gt;, &lt;li&gt;
                </div>
              </div>
            )}
          </div>
        </StandardCard>

        {/* Actions */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <StandardButton
                variant="primary"
                onClick={handleSave}
                disabled={loading || saving}
                className="w-full sm:w-auto order-1"
              >
                <i className="fas fa-save mr-2"></i>
                {saving ? 'Se salvează...' : 'Salvează'}
              </StandardButton>

              <StandardButton
                variant="secondary"
                onClick={handleReset}
                disabled={loading || saving}
                className="w-full sm:w-auto order-3 sm:order-2"
              >
                <i className="fas fa-undo mr-2"></i>
                <span className="hidden sm:inline">Resetează la versiunea implicită</span>
                <span className="sm:hidden">Resetează</span>
              </StandardButton>

              <StandardButton
                variant="secondary"
                onClick={() => window.open('/despre-noi', '_blank')}
                disabled={loading}
                className="w-full sm:w-auto order-2 sm:order-3"
              >
                <i className="fas fa-external-link-alt mr-2"></i>
                <span className="hidden sm:inline">Vezi pagina publică</span>
                <span className="sm:hidden">Vezi pagina</span>
              </StandardButton>
            </div>
          </div>
        </StandardCard>

        {/* Help */}
        <StandardCard>
          <div className="p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="fas fa-question-circle mr-2 text-blue-600"></i>
              Ajutor pentru editare
            </h3>
            
            <div className="space-y-3 text-sm text-gray-600">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Tag-uri HTML permise:</h4>
                  <ul className="space-y-1">
                    <li><code className="bg-gray-100 px-1 rounded">&lt;h1&gt;</code> - Titlu principal</li>
                    <li><code className="bg-gray-100 px-1 rounded">&lt;h2&gt;</code> - Titlu secțiune</li>
                    <li><code className="bg-gray-100 px-1 rounded">&lt;h3&gt;</code> - Subtitlu</li>
                    <li><code className="bg-gray-100 px-1 rounded">&lt;p&gt;</code> - Paragraf</li>
                    <li><code className="bg-gray-100 px-1 rounded">&lt;strong&gt;</code> - Text bold</li>
                    <li><code className="bg-gray-100 px-1 rounded">&lt;ul&gt;</code> și <code className="bg-gray-100 px-1 rounded">&lt;li&gt;</code> - Listă</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Sfaturi:</h4>
                  <ul className="space-y-1">
                    <li>• Folosește Preview pentru a vedea rezultatul</li>
                    <li>• Selectează text și apasă butoanele pentru formatare rapidă</li>
                    <li>• Salvează frecvent modificările</li>
                    <li>• Testează pagina publică după salvare</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </StandardCard>
      </div>
    </AdminLayout>
  );
};

export default AboutContentManagement;
