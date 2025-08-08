import React, { useState, useEffect } from 'react';

function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  // Show button when page is scrolled up to given distance
  const toggleVisibility = () => {
    if (window.pageYOffset > 300) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  };

  // Set the top coordinate to 0
  // Make scrolling smooth
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    window.addEventListener('scroll', toggleVisibility);
    return () => {
      window.removeEventListener('scroll', toggleVisibility);
    };
  }, []);  return (
    <div className="fixed bottom-20 right-4 z-40">
      {isVisible && (
        <button
          type="button"
          onClick={scrollToTop}
          className="w-14 h-14 rounded-full shadow-lg transition-all duration-300 flex items-center justify-center text-white hover:scale-105 shadow-xl"
          style={{ 
            background: 'linear-gradient(135deg, rgb(74, 114, 160) 0%, rgb(44, 82, 130) 100%)'
          }}
          aria-label="Înapoi la început"
        >
          <i className="fas fa-arrow-up text-xl"></i>
        </button>
      )}
    </div>
  );
}

export default BackToTop;
