const express = require('express');
const axios = require('axios');
const router = express.Router();
const { protect } = require('../middleware/auth');

// Azure OpenAI configuration
const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT;
const AZURE_OPENAI_API_KEY = process.env.AZURE_OPENAI_API_KEY;
const AZURE_OPENAI_DEPLOYMENT_NAME = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o';

// Import prompts for institution search
const { constructInstitutionSearchPrompt } = require('./ai/institutionSearch');
const { constructWorkSearchPrompt } = require('./ai/workSearch');
const { constructProductionSearchPrompt } = require('./ai/productionSearch');

/**
 * @route POST /api/ai/search-person
 * @description Search for person data using Azure OpenAI
 * @access Private
 */
router.post('/search-person', protect, async (req, res) => {
  try {
    const { name, sources = ['imdb', 'cinemagia', 'wikipedia'] } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Person name is required" });
    }

    // Validate Azure OpenAI configuration
    if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
      return res.status(500).json({ message: "Azure OpenAI configuration is missing" });
    }

    // Construct the prompt for the AI
    const prompt = constructPersonSearchPrompt(name, sources);

    // Call Azure OpenAI API
    const response = await axios.post(
      `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`, 
      {
        messages: [
          { role: "system", content: "Ești un asistent AI care ajută la găsirea și formatarea informațiilor despre persoane din industria culturală (actori, regizori, scriitori etc.) din surse precum IMDB, Cinemagia și Wikipedia sau de pe Web." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_API_KEY
        }
      }
    );

    // Parse the response
    let personData;
    try {
      const content = response.data.choices[0].message.content;
      personData = JSON.parse(content);
      // Debug log: output the imageUrl and full personData
      console.log("AI personData:", JSON.stringify(personData, null, 2));
      if (personData.imageUrl) {
        console.log("AI imageUrl:", personData.imageUrl);
      } else {
        console.log("AI imageUrl is missing or empty");
      }
    } catch (error) {
      console.error("Failed to parse AI response:", error);
      return res.status(500).json({ message: "Failed to parse AI response" });
    }

    // --- Wikipedia fallback for imageUrl ---
    async function fetchWikipediaInfoboxImage(wikipediaUrl) {
      try {
        if (!wikipediaUrl) return null;
        // Extract the page title from the URL
        const match = wikipediaUrl.match(/\/wiki\/([^#?]+)/);
        if (!match) return null;
        const pageTitle = decodeURIComponent(match[1]);
        // Query the summary endpoint for the thumbnail
        const summaryUrl = `https://ro.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
        const summaryRes = await axios.get(summaryUrl);
        if (summaryRes.data && summaryRes.data.thumbnail && summaryRes.data.thumbnail.source) {
          return summaryRes.data.thumbnail.source;
        }
        // Try to get the main image from the page media-list endpoint (for higher quality)
        const mediaUrl = `https://ro.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(pageTitle)}`;
        const mediaRes = await axios.get(mediaUrl);
        if (mediaRes.data && Array.isArray(mediaRes.data.items)) {
          // Find the first image in the infobox (type: image, section: infobox)
          const infoboxImage = mediaRes.data.items.find(item => item.type === 'image' && item.section === 'infobox');
          if (infoboxImage && infoboxImage.srcset && infoboxImage.srcset.length > 0) {
            // Return the largest image in srcset
            return infoboxImage.srcset[infoboxImage.srcset.length - 1].src;
          } else if (infoboxImage && infoboxImage.src) {
            return infoboxImage.src;
          }
        }
        return null;
      } catch (err) {
        console.error('Wikipedia image fallback error:', err.message);
        return null;
      }
    }

    // If imageUrl is missing or not a Wikipedia image, try to fetch from Wikipedia
    if (!personData.imageUrl || (personData.wikipediaUrl && !personData.imageUrl.includes('wikipedia.org'))) {
      if (personData.wikipediaUrl) {
        const wikiImage = await fetchWikipediaInfoboxImage(personData.wikipediaUrl);
        if (wikiImage) {
          personData.imageUrl = wikiImage;
          console.log('Wikipedia fallback imageUrl:', wikiImage);
        }
      }
    }
    // --- End Wikipedia fallback ---

    // Return the AI-generated data (with fallback image if needed)
    return res.json({ personData });
  } catch (error) {
    console.error("AI search error:", error.message);
    return res.status(500).json({ message: "Failed to search for person data", error: error.message });
  }
});

/**
 * Helper function to construct the prompt for Azure OpenAI
 */
function constructPersonSearchPrompt(name, sources) {
  const sourcesText = sources.join(", ");
  
  return `
    Caută informații despre "${name}", care este un profesionist în industria culturală (actor, regizor, scriitor, coregraf, compozitor etc.), cu accent pe teatru, film, dans, muzică sau alte arte performative.
    
    Caută în următoarele surse: ${sourcesText}. Dacă persoana este română sau activă în România, prioritizează sursele românești, inclusiv Cinemagia și Wikipedia în limba română.

    Pentru numele românești, te rog să identifici corect care este prenumele și care este numele de familie. Formatele de nume românești pun de obicei numele de familie după prenume (de exemplu, "Ion Caramitru", unde "Ion" este prenumele și "Caramitru" este numele de familie).
    
    Extrage următoarele informații și formatează-le ca un obiect JSON:
    - firstName: Prenumele persoanei    - lastName: Numele de familie al persoanei
    - profession: Profesia sau rolul principal în industrie (ex: "actor", "regizor", "coregraf")
    - birthDate: Data nașterii în format AAAA-LL-ZZ 
    - deathDate: Data decesului în format AAAA-LL-ZZ (dacă este decedat, altfel pui - acest câmp)
    - countryOfBirth: Țara în care s-a născut
    - birthPlace: Locul nașterii (orașul și țara, dacă sunt disponibile)
    - deathPlace: Locul decesului (orașul și țara, dacă sunt disponibile)
    - countriesOfActivity: Array cu țările în care a activat (prioritizează informațiile corecte)
    - biography: O biografie concisă în limba română dacă persoana este română, altfel în engleză (300-500 de cuvinte)
    - wikipediaUrl: Link către pagina de Wikipedia (dacă există)
    - imdbUrl: Link către pagina IMDB (dacă există)
    - cinemagiaProfil: Link către profilul Cinemagia (dacă există)
    - awards: Array cu premiile notabile primite (focusează-te pe cele importante)
    - knownFor: Array cu operele sau realizările pentru care este cunoscut(ă) (cele mai semnificative contribuții)
    - imageUrl: Dacă persoana are pagină de Wikipedia, returnează imaginea principală sau thumbnail-ul de pe Wikipedia (preferabil din infobox). În caz contrar, folosește altă sursă publică pentru imageUrl, dacă este disponibilă.
    
    Dacă nu poți găsi informații de încredere pentru un câmp, omite-l din JSON în loc să oferi date potențial incorecte.
    
    Răspunde DOAR cu obiectul JSON valid, fără explicații sau text suplimentar.
  `;
}

/**
 * @route POST /api/ai/detect-persons
 * @description Detect persons mentioned in text using Azure OpenAI
 * @access Private
 */
router.post('/detect-persons', protect, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim() === '') {
      return res.status(400).json({ message: "Text is required" });
    }

    // Validate Azure OpenAI configuration
    if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
      return res.status(500).json({ message: "Azure OpenAI configuration is missing" });
    }

    // Construct the prompt for person detection
    const prompt = `
      Please identify all persons (real people) mentioned in the following text from a Romanian theater production description. The text is in Romanian language.
      
      Focus on finding actors, directors, playwrights, composers, choreographers, and other culture industry professionals.
      
      Return ONLY a valid JSON array of full names (no explanations or additional text), for example:
      ["Ion Caramitru", "Maia Morgenstern", "Mihai Eminescu"]
      
      If no persons are detected, return an empty array: []

      TEXT:
      ${text}
    `;

    // Call Azure OpenAI API
    const response = await axios.post(
      `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`, 
      {
        messages: [
          { role: "system", content: "Ești un asistent care identifică persoane reale menționate în text, concentrându-se pe profesioniști din domeniul cultural și artistic." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 500,
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_API_KEY
        }
      }
    );

    // Parse the response
    let persons;
    try {
      const content = response.data.choices[0].message.content;
      const parsedResponse = JSON.parse(content);
      
      // Check if the response has a persons array or is directly an array
      persons = Array.isArray(parsedResponse) ? parsedResponse : 
               (parsedResponse.persons ? parsedResponse.persons : []);
      
    } catch (error) {
      console.error("Failed to parse AI response for person detection:", error);
      return res.status(500).json({ message: "Failed to parse AI response" });
    }

    return res.json({ persons });
  } catch (error) {
    console.error("AI person detection error:", error.message);
    return res.status(500).json({ message: "Failed to detect persons in text", error: error.message });
  }
});

/**
 * @route POST /api/ai/search-institution
 * @description Search for institution data using Azure OpenAI
 * @access Private
 */
router.post('/search-institution', protect, async (req, res) => {
  try {
    const { name, sources = ['wikipedia', 'google'] } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Institution name is required" });
    }

    // Validate Azure OpenAI configuration
    if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
      console.error("Azure OpenAI configuration is missing:", {
        endpoint: !!AZURE_OPENAI_ENDPOINT,
        apiKey: !!AZURE_OPENAI_API_KEY
      });
      return res.status(500).json({ message: "Azure OpenAI configuration is missing" });
    }

    console.log(`Processing institution search for: "${name}" with sources: ${sources.join(', ')}`);

    // Construct the prompt for the AI
    const prompt = constructInstitutionSearchPrompt(name, sources);    
      // Call Azure OpenAI API
    console.log(`Calling Azure OpenAI API at: ${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions`);
    const response = await axios.post(
      `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`, 
      {
        messages: [
          { role: "system", content: "Ești un asistent AI care ajută la găsirea și formatarea informațiilor despre instituții culturale precum teatre, filarmonici, muzee etc. Trebuie să fii foarte precis și să returnezi doar informații verificate, folosind null pentru orice date nesigure." },
          { role: "user", content: prompt }        ],
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_API_KEY
        },
        timeout: 60000 // Crescut timeout-ul la 60 de secunde
      }
    );    // Extract the content from the AI response
    const aiContent = response.data.choices[0].message.content;
    // Parse the JSON response
    let institutionData;
    try {
      institutionData = JSON.parse(aiContent);
      console.log(`Successfully parsed AI response for institution "${name}":`, JSON.stringify(institutionData, null, 2));
      
      // Sanitizare și validare a datelor
      // Verifică dacă structura JSON este corectă și adaugă câmpuri obligatorii lipsă
      
      // Adăugăm confidence dacă lipsește
      if (institutionData.confidence === undefined) {
        console.warn("AI response missing confidence field - adding default value");
        institutionData.confidence = 0.9;
      }
      
      // Verifică și adaugă adresă dacă lipsește
      if (!institutionData.address) {
        console.warn("AI response missing address field - adding empty structure");
        institutionData.address = {
          street: null,
          city: null,
          county: null,
          country: "România",
          postalCode: null
        };
      } else {
        // Asigură-te că toate proprietățile adresei există
        institutionData.address.street = institutionData.address.street || null;
        institutionData.address.city = institutionData.address.city || null;
        institutionData.address.county = institutionData.address.county || null;
        institutionData.address.country = institutionData.address.country || "România";
        institutionData.address.postalCode = institutionData.address.postalCode || null;
      }
      
      // Verifică și adaugă contact dacă lipsește
      if (!institutionData.contact) {
        console.warn("AI response missing contact field - adding empty structure");
        institutionData.contact = {
          email: null,
          phone: null,
          website: null
        };
      } else {
        // Asigură-te că toate proprietățile de contact există
        institutionData.contact.email = institutionData.contact.email || null;
        institutionData.contact.phone = institutionData.contact.phone || null;
        institutionData.contact.website = institutionData.contact.website || null;
      }
      
      // Verifică și adaugă imageUrl dacă lipsește
      if (!institutionData.imageUrl) {
        console.log("AI response missing imageUrl field - adding null value");
        institutionData.imageUrl = null;
      }
      
      // Verifică dacă există surse
      if (!institutionData.sources || !Array.isArray(institutionData.sources)) {
        institutionData.sources = [];
      }
        // Asigură-te că foundedYear este null sau număr
      if (institutionData.foundedYear && typeof institutionData.foundedYear !== 'number') {
        const parsedYear = parseInt(institutionData.foundedYear);
        institutionData.foundedYear = !isNaN(parsedYear) ? parsedYear : null;
      }
      
      // Asigură-te că descrierea există
      institutionData.description = institutionData.description || null;
      
      console.log("Sanitized institution data:", JSON.stringify(institutionData, null, 2));
      
    } catch (error) {
      console.error("Failed to parse AI response for institution search:", error);
      console.error("Raw AI response:", aiContent);
      return res.status(500).json({ message: "Failed to parse AI response" });
    }
    
    return res.json({ institutionData });
  } catch (error) {
    console.error("AI institution search error:", error.message);
    
    // Verifică dacă este o eroare de timeout și returnează un răspuns simulat
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      console.log("Timeout detected, returning simulated response");
        // Simulăm un răspuns cu date generale despre instituție
      const simulatedData = {
        name: name,
        type: name.toLowerCase().includes('teatr') ? 'theater' : 
              name.toLowerCase().includes('oper') ? 'opera' : 
              name.toLowerCase().includes('filarmonic') ? 'philharmonic' : 
              name.toLowerCase().includes('center') || name.toLowerCase().includes('centru') ? 'cultural-center' : 
              'other',
        foundedYear: null,
        address: {
          street: null,
          city: null,
          county: null,
          country: "România",
          postalCode: null
        },
        contact: {
          email: null,
          phone: null,
          website: null
        },
        description: `${name} este o instituție culturală din România.`,
        imageUrl: null,
        sources: [],
        confidence: 0.7,
        simulatedResponse: true
      };
      
      return res.json({ institutionData: simulatedData });
    }
    
    // Log more detailed information about the error
    if (error.response) {
      console.error("Azure OpenAI API response error:", {
        status: error.response.status,
        data: error.response.data,
        headers: error.response.headers
      });
    } else if (error.request) {
      console.error("No response received from Azure OpenAI API");
    } else {
      console.error("Error setting up Azure OpenAI API request:", error.stack);
    }
    
    return res.status(500).json({ 
      message: "Failed to search for institution", 
      error: error.message,
      details: error.response?.data || undefined 
    });
  }
});

/**
 * @route POST /api/ai/search-work
 * @description Search for work data using Azure OpenAI
 * @access Private
 */
router.post('/search-work', protect, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ message: "Work title is required" });
    }
    if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
      return res.status(500).json({ message: "Azure OpenAI configuration is missing" });
    }
    const prompt = constructWorkSearchPrompt(title);
    const response = await axios.post(
      `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
      {
        messages: [
          { role: "system", content: "Ești un asistent AI care ajută la găsirea și formatarea informațiilor despre opere literare (cărți, piese de teatru, poezii etc.) pentru o bază de date culturală românească." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_API_KEY
        }
      }
    );    let workData;
    try {
      const content = response.data.choices[0].message.content;
      workData = JSON.parse(content);
      
      // Asigură-te că imageUrl există sau este null
      if (!workData.imageUrl) {
        console.log("Work data missing imageUrl - setting to null");
        workData.imageUrl = null;
      }
      
    } catch (error) {
      console.error("Failed to parse AI response for work search:", error);
      return res.status(500).json({ message: "Failed to parse AI response" });
    }    return res.json({ workData });
  } catch (error) {
    console.error("AI work search error:", error.message);
    return res.status(500).json({ message: "Failed to search for work data", error: error.message });
  }
});

/**
 * @route POST /api/ai/search-production
 * @description Search for production data using Azure OpenAI
 * @access Private
 */
router.post('/search-production', protect, async (req, res) => {
  try {
    const { title, sources = ['google', 'cultural-websites'] } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Production title is required" });
    }

    // Validate Azure OpenAI configuration
    if (!AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_API_KEY) {
      return res.status(500).json({ message: "Azure OpenAI configuration is missing" });
    }

    // Construct the prompt for the AI
    const prompt = constructProductionSearchPrompt(title, sources);
    
    // Call Azure OpenAI API
    const response = await axios.post(
      `${AZURE_OPENAI_ENDPOINT}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT_NAME}/chat/completions?api-version=2023-07-01-preview`,
      {
        messages: [
          { role: "system", content: "Ești un asistent AI care ajută la găsirea și formatarea informațiilor despre producții teatrale și culturale pentru o bază de date culturală românească." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: "json_object" }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': AZURE_OPENAI_API_KEY
        }
      }
    );

    // Parse the response
    let productionData;
    try {
      const content = response.data.choices[0].message.content;
      productionData = JSON.parse(content);
      
      // Make sure imageUrl exists or is null
      if (!productionData.imageUrl) {
        console.log("Production data missing imageUrl - setting to null");
        productionData.imageUrl = null;
      }
      
    } catch (error) {
      console.error("Failed to parse AI response for production search:", error);
      return res.status(500).json({ message: "Failed to parse AI response" });
    }
    
    return res.json({ productionData });
  } catch (error) {
    console.error("AI production search error:", error.message);
    return res.status(500).json({ message: "Failed to search for production data", error: error.message });
  }
});

module.exports = router;
