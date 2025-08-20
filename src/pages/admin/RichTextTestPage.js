import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard } from '../../components/common';
import RichTextEditor from '../../components/common/RichTextEditor';
import EditableTextSection from '../../components/common/EditableTextSection';

const RichTextTestPage = () => {
  const { isAdmin } = useAuth();
  const [testContent, setTestContent] = useState('Acesta este un <strong>test</strong> pentru editorul de text rich.');
  const [editingMode, setEditingMode] = useState(false);

  if (!isAdmin()) {
    return <Navigate to="/login" replace />;
  }

  const handleSave = async (content) => {
    console.log('Saving content:', content);
    setTestContent(content);
    return Promise.resolve();
  };

  const handleContentUpdate = (fieldName, newContent) => {
    console.log(`Field ${fieldName} updated with:`, newContent);
    setTestContent(newContent);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Test Rich Text Editor</h1>
            <p className="text-gray-600">Testarea funcționalității de editare text rich pentru administratori</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* RichTextEditor Component Test */}
          <StandardCard>
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">RichTextEditor Component</h2>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setEditingMode(!editingMode)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                  >
                    {editingMode ? 'Anulează editarea' : 'Editează conținutul'}
                  </button>
                </div>

                <RichTextEditor
                  value={testContent}
                  onChange={setTestContent}
                  onSave={handleSave}
                  onCancel={() => setEditingMode(false)}
                  label="Test Content"
                  isEditing={editingMode}
                  placeholder="Introduceți conținutul aici..."
                />
              </div>
            </div>
          </StandardCard>

          {/* EditableTextSection Component Test */}
          <StandardCard>
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">EditableTextSection Component</h2>
              
              <div className="space-y-4">
                <EditableTextSection
                  title="Biografie Test"
                  icon="fas fa-book-open"
                  content={testContent}
                  type="person"
                  entityId="test"
                  fieldName="biography"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată biografia pentru această persoană."
                />

                <EditableTextSection
                  title="Descriere Test"
                  icon="fas fa-align-left"
                  content=""
                  type="institution"
                  entityId="test"
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o descriere pentru această instituție."
                />
              </div>
            </div>
          </StandardCard>
        </div>

        {/* Content Preview */}
        <StandardCard>
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Content Preview</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Raw HTML:</h3>
              <pre className="text-xs text-gray-600 mb-4 overflow-x-auto">{testContent}</pre>
              
              <h3 className="text-sm font-medium text-gray-700 mb-2">Rendered:</h3>
              <div 
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: testContent }}
              />
            </div>
          </div>
        </StandardCard>

        {/* Feature Overview */}
        <StandardCard>
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Rich Text Features</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-green-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-green-800 mb-2">Formatare text</h3>
                <ul className="text-xs text-green-700 space-y-1">
                  <li>• Bold, Italic, Underline</li>
                  <li>• Strikethrough</li>
                  <li>• Culori text personalizate</li>
                  <li>• Fonturi multiple</li>
                  <li>• Mărimi font</li>
                </ul>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-blue-800 mb-2">Liste și structură</h3>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• Liste cu puncte</li>
                  <li>• Liste numerotate</li>
                  <li>• Aliniere text (stânga, centru, dreapta)</li>
                </ul>
              </div>

              <div className="bg-purple-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-purple-800 mb-2">Control acces</h3>
                <ul className="text-xs text-purple-700 space-y-1">
                  <li>• Doar administratorii pot edita</li>
                  <li>• Salvare automată în baza de date</li>
                  <li>• Vizualizare pentru toți utilizatorii</li>
                  <li>• Validare și sanitizare conținut</li>
                </ul>
              </div>
            </div>
          </div>
        </StandardCard>
      </div>
    </AdminLayout>
  );
};

export default RichTextTestPage;
