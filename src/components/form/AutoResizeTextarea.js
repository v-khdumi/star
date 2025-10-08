import React, { useEffect, useRef, useCallback } from 'react';

const AutoResizeTextarea = ({
  value,
  onChange,
  placeholder,
  className = '',
  minRows = 3,
  maxRows = 10,
  rows = 3,
  disabled = false,
  name,
  id,
  autoResize = true,
  ...props
}) => {
  const textareaRef = useRef(null);
  // Auto-resize function
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto';
    
    // Calculate the number of lines
    const lineHeight = parseInt(window.getComputedStyle(textarea).lineHeight);
    const padding = parseInt(window.getComputedStyle(textarea).paddingTop) + 
                   parseInt(window.getComputedStyle(textarea).paddingBottom);
    
    // Calculate min and max height based on rows
    const minHeight = (lineHeight * minRows) + padding;
    const maxHeight = (lineHeight * maxRows) + padding;
    
    // Set height based on content, but within min/max bounds
    let newHeight = Math.max(minHeight, textarea.scrollHeight);
    newHeight = Math.min(maxHeight, newHeight);
    
    textarea.style.height = `${newHeight}px`;
  }, [minRows, maxRows]);  // Auto-resize on value change
  useEffect(() => {
    if (autoResize) {
      resizeTextarea();
    }
  }, [value, resizeTextarea, autoResize]);

  // Auto-resize on mount
  useEffect(() => {
    if (autoResize) {
      resizeTextarea();
    }
  }, [resizeTextarea, autoResize]);
  const handleChange = (e) => {
    if (onChange) {
      onChange(e);
    }
    // Delay auto-resize to ensure the value is updated
    if (autoResize) {
      setTimeout(resizeTextarea, 0);
    }
  };
  // Calculate if content exceeds maxRows to determine if we should enable scrolling
  const shouldScroll = useRef(false);
  
  // Check if content requires scrolling after resize
  useEffect(() => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const lineHeight = parseInt(window.getComputedStyle(textarea).lineHeight);
    const padding = parseInt(window.getComputedStyle(textarea).paddingTop) + 
                   parseInt(window.getComputedStyle(textarea).paddingBottom);
    
    const maxHeight = (lineHeight * maxRows) + padding;
    
    // Enable scrolling if content height exceeds max height
    shouldScroll.current = textarea.scrollHeight > maxHeight;
  }, [value, maxRows]);

  return (
    <textarea
      ref={textareaRef}
      id={id}
      name={name}
      value={value || ''}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      className={`resize-none transition-all duration-200 ${shouldScroll.current ? 'overflow-y-auto' : 'overflow-hidden'} ${className}`}
      style={{
        minHeight: `${20 * minRows + 16}px`, // Fallback min-height
        maxHeight: `${20 * maxRows + 16}px`, // Fallback max-height
      }}
      {...props}
    />
  );
};

export default AutoResizeTextarea;
