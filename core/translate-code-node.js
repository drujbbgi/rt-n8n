// =============================================================================
// TRANSLATION FUNCTION FOR N8N CODE NODES
// =============================================================================
// This code can be pasted directly into any n8n Code node
// Uses MyMemory Free Translation API (5000 chars/day limit)
// Alternative: LibreTranslate (self-hosted or use public instance)
//
// Usage in Code Node:
// const translated = await translateText("Hello World", "fr");
// const fields = await translateFields(productData, ["name", "description"]);
// =============================================================================

/**
 * Translate a single text string using MyMemory API
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language (default: 'fr')
 * @param {string} sourceLang - Source language (default: 'en')
 * @returns {Promise<string>} Translated text
 */
async function translateText(text, targetLang = 'fr', sourceLang = 'en') {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return text;
  }

  try {
    // Use MyMemory Free API
    const encodedText = encodeURIComponent(text);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLang}|${targetLang}`;

    const response = await $http.get(url);

    if (response?.responseData?.translatedText) {
      return response.responseData.translatedText;
    }

    return text; // Return original if translation fails
  } catch (error) {
    console.error('Translation error:', error.message);
    return text; // Return original on error
  }
}

/**
 * Translate multiple fields in an object
 * @param {Object} data - Object containing fields to translate
 * @param {Array<string>} fieldsToTranslate - Array of field names to translate
 * @param {string} targetLang - Target language (default: 'fr')
 * @returns {Promise<Object>} Object with translated fields
 */
async function translateFields(data, fieldsToTranslate, targetLang = 'fr') {
  const result = { ...data };

  for (const field of fieldsToTranslate) {
    if (result[field] && typeof result[field] === 'string' && result[field].trim()) {
      try {
        result[field] = await translateText(result[field], targetLang);
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Error translating field '${field}':`, error.message);
        // Keep original value on error
      }
    }
  }

  return result;
}

/**
 * Batch translate multiple texts
 * @param {Array<string>} texts - Array of texts to translate
 * @param {string} targetLang - Target language (default: 'fr')
 * @returns {Promise<Array<string>>} Array of translated texts
 */
async function translateBatch(texts, targetLang = 'fr') {
  const translated = [];

  for (const text of texts) {
    translated.push(await translateText(text, targetLang));
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  return translated;
}

// =============================================================================
// ALTERNATIVE: LibreTranslate (Unlimited, self-hosted or public instance)
// =============================================================================
/**
 * Translate using LibreTranslate (free, open-source)
 * Public instance: https://libretranslate.com (or self-host for unlimited use)
 */
async function translateTextLibre(text, targetLang = 'fr', sourceLang = 'en') {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return text;
  }

  try {
    const url = 'https://libretranslate.com/translate';
    const response = await $http.post(url, {
      q: text,
      source: sourceLang,
      target: targetLang,
      format: 'text'
    });

    if (response?.translatedText) {
      return response.translatedText;
    }

    return text;
  } catch (error) {
    console.error('LibreTranslate error:', error.message);
    return text;
  }
}

// =============================================================================
// EXAMPLE USAGE IN N8N CODE NODE
// =============================================================================

// Process all items and translate specific fields
const items = $input.all();
const translatedItems = [];

for (const item of items) {
  const data = item.json;

  // Define which fields to translate
  const fieldsToTranslate = [
    'name',
    'product',
    'description',
    'short-description',
    'long-description',
    'features',
    'benefits',
    'primary-applications',
    'contaminants',
    'media-color',
    'media-structure',
    'media-sub-category',
    'packaging-tooltip',
    'variation-name'
  ];

  // Translate the fields
  const translatedData = await translateFields(data, fieldsToTranslate, 'fr');

  translatedItems.push({
    json: translatedData
  });
}

return translatedItems;
