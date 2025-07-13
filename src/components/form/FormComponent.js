/**
 * FormComponent Factory
 * 
 * This factory creates standardized form components using a consistent pattern.
 * It provides a unified way to handle form components with consistent behavior
 * and styling throughout the application.
 */
import React from 'react';

const FormComponent = {
  /**
   * Creates a new form component using the factory pattern
   * @param {Object} config - Configuration for the form component
   * @param {string|module} config.componentPath - Path or imported module
   * @param {string} config.componentName - Name of the component
   * @returns {React.Component} - The wrapped form component
   */
  new: (config) => {
    // Get the component - either directly imported or requiring it
    let ActualComponent;
      // Always use the imported component directly
    ActualComponent = config.componentPath;
    
    // Return a wrapped component with standard props and behavior
    const WrappedComponent = (props) => {
      return <ActualComponent {...props} />;
    };
    
    // Set display name for the component
    WrappedComponent.displayName = config.componentName || 'FormComponent';
    
    return WrappedComponent;
  }
};

export default FormComponent;
