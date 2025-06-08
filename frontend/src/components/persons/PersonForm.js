// Import the FormComponent factory
import FormComponent from '../form/FormComponent';
import PersonFormNew from './PersonForm.new';

// Use the factory pattern to create a PersonForm
const PersonForm = FormComponent.new({
  componentPath: PersonFormNew,
  componentName: 'PersonForm'
});

// Export the component created by the factory
export default PersonForm;