import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import '../../styles/rich-text-content.css';

const RichTextEditor = ({ 
  value = '', 
  onChange, 
  onSave,
  onCancel,
  placeholder = 'Introduceți textul aici...',
  label,
  isEditing = false 
}) => {
  const { isAdmin } = useAuth();
  const editorRef = useRef(null);
  const [isEditMode, setIsEditMode] = useState(isEditing);
  const [content, setContent] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setContent(value);
  }, [value]);

  useEffect(() => {
    setIsEditMode(isEditing);
  }, [isEditing]);  // Initialize editor with content
  useEffect(() => {
    if (editorRef.current && isEditMode) {
      // Prevent text direction issues by setting content carefully
      const currentEditor = editorRef.current;
      
      // Temporarily disable contentEditable to avoid direction issues
      currentEditor.contentEditable = false;
      
      // Clear and set content
      currentEditor.innerHTML = content || '';
      
      // Re-enable contentEditable
      currentEditor.contentEditable = true;
      
      // Focus and set cursor at the end of content
      if (content && content.length > 0) {
        currentEditor.focus();
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(currentEditor);
        range.collapse(false); // false = at the end
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, [isEditMode, content]);

  const handleFormatting = (command, value = null) => {
    document.execCommand(command, false, value);
    editorRef.current.focus();
  };

  const handleColorChange = (color) => {
    handleFormatting('foreColor', color);
  };

  const handleFontSizeChange = (size) => {
    handleFormatting('fontSize', size);
  };

  const handleFontFamilyChange = (fontFamily) => {
    handleFormatting('fontName', fontFamily);
  };
  const handleSave = async () => {
    if (!editorRef.current) return;
    
    // Get the HTML content and clean it
    let htmlContent = editorRef.current.innerHTML;
    
    // Clean up empty tags and normalize content
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    
    // Remove empty elements and normalize
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    if (textContent.trim() === '') {
      htmlContent = ''; // If only whitespace, treat as empty
    }
    
    setContent(htmlContent);
    setSaving(true);
    
    try {
      if (onSave) {
        await onSave(htmlContent);
      }
      if (onChange) {
        onChange(htmlContent);
      }
      setIsEditMode(false);
    } catch (error) {
      console.error('Error saving content:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditMode(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = content;
    }
    if (onCancel) {
      onCancel();
    }
  };

  const handleEdit = () => {
    if (isAdmin()) {
      setIsEditMode(true);
      // Small delay to ensure the contentEditable div is available
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
        }
      }, 100);
    }
  };

  const colors = [
    '#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', 
    '#FF00FF', '#00FFFF', '#800080', '#FFA500', '#008000'
  ];

  const fontSizes = [
    { label: 'Mic', value: '1' },
    { label: 'Normal', value: '3' },
    { label: 'Mare', value: '5' },
    { label: 'Foarte mare', value: '7' }
  ];

  const fontFamilies = [
    'Arial',
    'Times New Roman',
    'Courier New',
    'Helvetica',
    'Georgia',
    'Verdana'
  ];
  // Display mode (non-editing)
  if (!isEditMode) {
    return (
      <div className="relative group">
        {label && (
          <div className="flex items-start justify-between mb-2">
            <label className="block text-left text-sm font-medium text-gray-700">
              {label}
            </label>
            {isAdmin() && (
              <button
                onClick={handleEdit}
                className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-xs text-blue-600 hover:text-blue-800 flex items-center"
                title="Editează conținutul"
              >
                <i className="fas fa-edit mr-1"></i>
                Editează
              </button>
            )}
          </div>
        )}        <div
          className="text-gray-700 text-sm leading-relaxed rich-text-content"
          dangerouslySetInnerHTML={{ __html: content || placeholder }}
        />
        {!content && isAdmin() && (
          <button
            onClick={handleEdit}
            className="mt-2 text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
          >
            <i className="fas fa-plus mr-1"></i>
            Adaugă conținut
          </button>
        )}
      </div>
    );
  }

  // Edit mode (only for admins)
  if (!isAdmin()) {
    return null;
  }
  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden bg-white shadow-sm">
      {label && (
        <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
          <label className="block text-left text-sm font-medium text-gray-700">{label}</label>
        </div>
      )}
      
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-200 p-2">
        <div className="flex flex-wrap items-center gap-1">
          {/* Basic formatting */}
          <div className="flex items-center border-r border-gray-300 pr-2 mr-2">
            <button
              onClick={() => handleFormatting('bold')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Îngroșat"
            >
              <i className="fas fa-bold"></i>
            </button>
            <button
              onClick={() => handleFormatting('italic')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Cursiv"
            >
              <i className="fas fa-italic"></i>
            </button>
            <button
              onClick={() => handleFormatting('underline')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Subliniat"
            >
              <i className="fas fa-underline"></i>
            </button>
            <button
              onClick={() => handleFormatting('strikeThrough')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Tăiat"
            >
              <i className="fas fa-strikethrough"></i>
            </button>
          </div>

          {/* Lists */}
          <div className="flex items-center border-r border-gray-300 pr-2 mr-2">
            <button
              onClick={() => handleFormatting('insertUnorderedList')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Listă cu puncte"
            >
              <i className="fas fa-list-ul"></i>
            </button>
            <button
              onClick={() => handleFormatting('insertOrderedList')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Listă numerotată"
            >
              <i className="fas fa-list-ol"></i>
            </button>
          </div>

          {/* Alignment */}
          <div className="flex items-center border-r border-gray-300 pr-2 mr-2">
            <button
              onClick={() => handleFormatting('justifyLeft')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Aliniere stânga"
            >
              <i className="fas fa-align-left"></i>
            </button>
            <button
              onClick={() => handleFormatting('justifyCenter')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Aliniere centru"
            >
              <i className="fas fa-align-center"></i>
            </button>
            <button
              onClick={() => handleFormatting('justifyRight')}
              className="px-2 py-1 text-sm hover:bg-gray-200 rounded"
              title="Aliniere dreapta"
            >
              <i className="fas fa-align-right"></i>
            </button>
          </div>

          {/* Font size */}
          <div className="border-r border-gray-300 pr-2 mr-2">
            <select 
              onChange={(e) => handleFontSizeChange(e.target.value)}
              className="text-xs border border-gray-300 rounded px-1 py-1"
              title="Mărime font"
            >
              <option value="">Mărime</option>
              {fontSizes.map(size => (
                <option key={size.value} value={size.value}>
                  {size.label}
                </option>
              ))}
            </select>
          </div>

          {/* Font family */}
          <div className="border-r border-gray-300 pr-2 mr-2">
            <select 
              onChange={(e) => handleFontFamilyChange(e.target.value)}
              className="text-xs border border-gray-300 rounded px-1 py-1"
              title="Font"
            >
              <option value="">Font</option>
              {fontFamilies.map(font => (
                <option key={font} value={font} style={{ fontFamily: font }}>
                  {font}
                </option>
              ))}
            </select>
          </div>

          {/* Colors */}
          <div className="flex items-center">
            {colors.map(color => (
              <button
                key={color}
                onClick={() => handleColorChange(color)}
                className="w-4 h-4 border border-gray-300 rounded mx-0.5 hover:scale-110 transition-transform"
                style={{ backgroundColor: color }}
                title={`Culoare: ${color}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Editor */}
      <div className="p-3">        <div
          ref={editorRef}
          contentEditable
          className="min-h-[120px] focus:outline-none text-sm leading-relaxed"
          style={{ 
            border: 'none',
            outline: 'none',
            direction: 'ltr',
            textAlign: 'left',
            unicodeBidi: 'embed'
          }}
          onInput={(e) => {
            const newContent = e.target.innerHTML;
            setContent(newContent);
            if (onChange) {
              onChange(newContent);
            }
          }}
          onPaste={(e) => {
            // Prevent pasting with different text direction
            e.preventDefault();
            const text = e.clipboardData.getData('text/plain');
            document.execCommand('insertText', false, text);
          }}
          placeholder={placeholder}
        />
      </div>

      {/* Action buttons */}
      <div className="bg-gray-50 border-t border-gray-200 p-3 flex justify-end space-x-2">
        <button
          onClick={handleCancel}
          className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded hover:bg-gray-100 transition-colors"
        >
          Anulează
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-3 py-1.5 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {saving ? (
            <>
              <i className="fas fa-spinner fa-spin mr-1"></i>
              Se salvează...
            </>
          ) : (
            <>
              <i className="fas fa-save mr-1"></i>
              Salvează
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default RichTextEditor;
