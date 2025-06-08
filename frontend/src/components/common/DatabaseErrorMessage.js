// src/components/common/DatabaseErrorMessage.js
import React from 'react';

const DatabaseErrorMessage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 bg-red-50 border border-red-200 rounded-lg shadow-sm">
      <div className="text-red-600 mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Problemă de Conexiune la Baza de Date</h2>
      <p className="text-gray-600 mb-6 text-center max-w-md">
        Nu s-a putut stabili conexiunea cu baza de date. Acest lucru poate fi cauzat de:
      </p>
      <ul className="list-disc text-gray-600 mb-6 pl-6 max-w-md">
        <li>Conexiune la internet instabilă</li>
        <li>Serverul bazei de date este offline sau inaccesibil</li>
        <li>Probleme cu setările firewall-ului</li>
        <li>Probleme temporare cu serverul</li>
      </ul>
      <p className="text-gray-600 mb-6 text-center max-w-md">
        Vă rugăm să contactați administratorul sistemului pentru asistență sau încercați din nou mai târziu.
      </p>
      <button 
        onClick={() => window.location.reload()} 
        className="bg-blue-600 text-white px-6 py-2 rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Reîncarcă Pagina
      </button>
    </div>
  );
};

export default DatabaseErrorMessage;
