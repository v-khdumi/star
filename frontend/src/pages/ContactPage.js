import React, { useState } from 'react';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardInput, StandardButton, StandardAlert } from '../components/common';

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Contact form data:', formData);
    // In a real app, you would send this data to your backend
    setSubmitted(true);
  };  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Contact' },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title="Contact" 
      subtitle="Intră în legătură cu echipa noastră pentru întrebări sau colaborări"
      icon="fas fa-envelope"
      breadcrumbs={breadcrumbs}
    >
      <div className="max-w-4xl mx-auto">
        {submitted ? (
          <StandardCard className="text-center">
            <div className="py-8">
              <i className="fas fa-check-circle text-green-500 text-5xl mb-4"></i>
              <h2 className="text-2xl font-semibold mb-4 text-gray-800">Mulțumim pentru mesaj!</h2>
              <p className="mb-6 text-gray-600">Vom reveni cu un răspuns în cel mai scurt timp.</p>
              <StandardButton 
                onClick={() => setSubmitted(false)}
                variant="primary"
              >
                Trimite alt mesaj
              </StandardButton>
            </div>
          </StandardCard>
        ) : (
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Contact Form */}
            <StandardCard>
              <h2 className="text-xl font-semibold mb-6 text-gray-800">Trimite un mesaj</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <StandardInput
                  label="Nume"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  icon="fas fa-user"
                />
                
                <StandardInput
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  icon="fas fa-envelope"
                />
                
                <StandardInput
                  label="Subiect"
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  icon="fas fa-tag"
                />
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <i className="fas fa-comment mr-2"></i>
                    Mesaj
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                    rows="6"
                    required
                    placeholder="Scrie mesajul tău aici..."
                  />
                </div>
                
                <StandardButton 
                  type="submit"
                  variant="primary"
                  size="large"
                  fullWidth
                >
                  <i className="fas fa-paper-plane mr-2"></i>
                  Trimite mesaj
                </StandardButton>
              </form>
            </StandardCard>
            
            {/* Contact Information */}
            <div className="space-y-6">
              <StandardCard>
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-map-marker-alt text-primary-600 text-2xl"></i>
                  </div>
                  <h3 className="font-semibold mb-2 text-gray-800">Adresă</h3>
                  <p className="text-gray-600">Centrul Național al Cinematografiei<br/>Str. Democrației nr. 15, București</p>
                </div>
              </StandardCard>
              
              <StandardCard>
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-phone text-primary-600 text-2xl"></i>
                  </div>
                  <h3 className="font-semibold mb-2 text-gray-800">Telefon</h3>
                  <p className="text-gray-600">+40 21 312 95 84</p>
                </div>
              </StandardCard>
              
              <StandardCard>
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-envelope text-primary-600 text-2xl"></i>
                  </div>
                  <h3 className="font-semibold mb-2 text-gray-800">Email</h3>
                  <p className="text-gray-600">contact@cnc.ro</p>
                </div>
              </StandardCard>
              
              <StandardCard>
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-clock text-primary-600 text-2xl"></i>
                  </div>
                  <h3 className="font-semibold mb-2 text-gray-800">Program</h3>
                  <p className="text-gray-600">Luni - Vineri<br/>09:00 - 17:00</p>
                </div>
              </StandardCard>
            </div>
          </div>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default ContactPage;