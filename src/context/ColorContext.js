import React, { createContext, useContext, useState, useEffect } from 'react';
import colorService from '../services/colorService';

const ColorContext = createContext();

export const useColors = () => {
  const context = useContext(ColorContext);
  if (!context) {
    throw new Error('useColors must be used within a ColorProvider');
  }
  return context;
};

export const ColorProvider = ({ children }) => {
  const [colors, setColors] = useState(() => colorService.getDefaultColors());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeColors();
  }, []);

  const initializeColors = async () => {
    try {
      console.log('🎨 [ColorContext] Initializing colors...');
      const loadedColors = await colorService.initializeColors();
      console.log('🎨 [ColorContext] Colors loaded:', loadedColors ? Object.keys(loadedColors).length + ' properties' : 'null/default');
      setColors(loadedColors);
    } catch (error) {
      console.error('❌ [ColorContext] Error initializing colors:', error);
      const defaultColors = colorService.getDefaultColors();
      setColors(defaultColors);
    } finally {
      setLoading(false);
    }
  };

  const updateColors = async (newColors) => {
    try {
      await colorService.saveColors(newColors);
      setColors(newColors);
      return { success: true };
    } catch (error) {
      console.error('Error updating colors:', error);
      throw error;
    }
  };

  const resetColors = async () => {
    try {
      const defaultColors = colorService.getDefaultColors();
      await colorService.saveColors(defaultColors);
      setColors(defaultColors);
      colorService.applyColorsToDOM(defaultColors);
      return { success: true };
    } catch (error) {
      console.error('Error resetting colors:', error);
      throw error;
    }
  };

  const value = {
    colors,
    loading,
    updateColors,
    resetColors,
    applyColors: (newColors) => colorService.applyColorsToDOM(newColors),
  };

  return (
    <ColorContext.Provider value={value}>
      {children}
    </ColorContext.Provider>
  );
};

export default ColorContext;
