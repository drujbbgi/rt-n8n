# French Translation Setup Guide for Carbon Workflow

This guide explains how to add French translation support to your Plytix → Webflow carbon workflow.

## Overview

We'll create a French version of the workflow (`carbon-workflow-fr.json`) that translates product data from English to French before syncing to Webflow.

## Components Created

1. **translation-service.json** - Reusable translation workflow (optional, advanced)
2. **translate-code-node.js** - Translation functions to paste directly into Code nodes (recommended)

## Setup Options

### Option 1: Simple Integration (Recommended)

Add translation directly into your workflow using Code nodes with the translation functions.

#### Step 1: Copy Your Existing Workflow

```bash
cp core/carbon-workflow-en.json core/carbon-workflow-fr.json
```

#### Step 2: Add Translation Node After Plytix Data Fetch

In your `carbon-workflow-fr.json`, add a new Code node right after you fetch product data from Plytix and before you map fields to Webflow.

**Node Name:** `Translate to French`

**Position:** After "GET Plytix Product by ID" and before "hasFieldChange Plytix-Webflow"

**Code to paste in the Code node:**

```javascript
// =============================================================================
// TRANSLATE PLYTIX DATA TO FRENCH
// =============================================================================

async function translateText(text, targetLang = 'fr', sourceLang = 'en') {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return text;
  }

  try {
    const encodedText = encodeURIComponent(text);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${sourceLang}|${targetLang}`;
    const response = await $http.get(url);

    if (response?.responseData?.translatedText) {
      return response.responseData.translatedText;
    }
    return text;
  } catch (error) {
    console.error('Translation error:', error.message);
    return text;
  }
}

async function translateFields(data, fieldsToTranslate, targetLang = 'fr') {
  const result = { ...data };

  for (const field of fieldsToTranslate) {
    if (result[field] && typeof result[field] === 'string' && result[field].trim()) {
      try {
        result[field] = await translateText(result[field], targetLang);
        // Small delay to avoid rate limiting (MyMemory: 5000 chars/day limit)
        await new Promise(resolve => setTimeout(resolve, 250));
      } catch (error) {
        console.error(`Error translating field '${field}':`, error.message);
      }
    }
  }

  return result;
}

// =============================================================================
// PROCESS ITEMS
// =============================================================================

const items = $input.all();
const translatedItems = [];

for (const item of items) {
  const data = item.json;

  // Get Plytix product data
  const plytixData = data.data && data.data[0] ? data.data[0] : {};
  const attributes = plytixData.attributes || {};

  // Translate product-level text fields
  const fieldsToTranslate = {
    // Product name/label
    'label': attributes.label || plytixData.label,

    // Descriptions
    'short_description': attributes.short_description,
    'long_description': attributes.long_description,
    'description': attributes.description,

    // Features & Benefits
    'features': attributes.features,
    'benefits': attributes.benefits,

    // Applications
    'primary_applications': attributes.primary_applications,
    'target_contaminants': attributes.target_contaminants,

    // Product details
    'variation_name': attributes.variation_name,
    'media_color': attributes.color,
    'media_structure': attributes.media_structure,
    'media_sub_category': attributes.media_sub_category,
    'product_line': attributes.product_line,
    'physical_form': attributes.physical_form,

    // Packaging
    'packaging_tooltip': attributes.packaging_tooltip,
  };

  // Translate all text fields
  const translatedFields = await translateFields(fieldsToTranslate, Object.keys(fieldsToTranslate), 'fr');

  // Update the attributes with translated values
  if (plytixData.attributes) {
    for (const [key, value] of Object.entries(translatedFields)) {
      if (value && value !== fieldsToTranslate[key]) {
        plytixData.attributes[key] = value;
      }
    }
  }

  // Update label if translated
  if (translatedFields.label && plytixData.label) {
    plytixData.label = translatedFields.label;
  }

  // Return updated item
  translatedItems.push({
    json: data
  });
}

return translatedItems;
```

#### Step 3: Update Webflow Collection ID

In your French workflow, you'll need to update the Webflow collection ID to point to your French product collection (if separate) or add a language field to distinguish French products.

Find all Webflow nodes and update the collection ID:
- Search for: `"collectionId":`
- Update to your French collection ID

#### Step 4: Test the Workflow

1. Import `carbon-workflow-fr.json` into n8n
2. Test with a single product first
3. Check the translated output in Webflow

---

### Option 2: Using Translation Service Workflow (Advanced)

If you want a centralized translation service that can be reused across multiple workflows:

#### Step 1: Import Translation Service

1. Import `translation-service.json` into n8n
2. Activate the workflow

#### Step 2: Call Translation Service from French Workflow

Add an "Execute Workflow" node in your `carbon-workflow-fr.json`:

**Node:** Execute Workflow
**Workflow:** Translation Service (EN to FR)
**Input:**
```json
{
  "fields": {
    "name": "={{ $json.attributes.label }}",
    "description": "={{ $json.attributes.long_description }}",
    "features": "={{ $json.attributes.features }}"
  }
}
```

**Output:** Use `{{ $json.fields.name }}` to access translated fields

---

## Translation API Options

### MyMemory (Default - Free)
- **Limit:** 5,000 characters/day (free)
- **Pros:** No API key required, good quality
- **Cons:** Daily limit
- **URL:** `https://api.mymemory.translated.net`

### LibreTranslate (Recommended for Production)
- **Limit:** Unlimited (self-hosted) or limited (public instance)
- **Pros:** Open source, self-hostable, no daily limits
- **Cons:** Requires Docker setup for self-hosting
- **URL:** `https://libretranslate.com` (public) or self-hosted
- **Self-hosting:** `docker run -ti --rm -p 5000:5000 libretranslate/libretranslate`

**To use LibreTranslate instead of MyMemory:**

Replace the `translateText` function with:

```javascript
async function translateText(text, targetLang = 'fr', sourceLang = 'en') {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return text;
  }

  try {
    const url = 'https://libretranslate.com/translate'; // or your self-hosted URL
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
```

---

## Fields That Should Be Translated

Based on your workflow analysis, these fields should be translated:

### Product Information
- `label` / `name` - Product name
- `short_description` - Short description
- `long_description` - Long description
- `description` - General description

### Marketing Content
- `features` - Product features (HTML list)
- `benefits` - Product benefits (HTML list)
- `primary_applications` - Applications (comma-separated)
- `target_contaminants` - Contaminants removed (comma-separated)

### Product Details
- `variation_name` - Variation/variant name
- `media_color` / `color` - Product color description
- `media_structure` - Media structure description
- `media_sub_category` - Sub-category name
- `product_line` - Product line name
- `physical_form` - Physical form description

### Packaging
- `packaging_tooltip` - Packaging information tooltip

### Fields That Should NOT Be Translated
- SKUs, IDs, technical codes
- Numeric values
- URLs, image paths
- Boolean values
- Category IDs (these should be mapped to French category IDs)

---

## Best Practices

### 1. Translation Caching
To avoid re-translating the same content, add a check:

```javascript
// Only translate if not already translated
if (!plytixData.attributes._french_translated) {
  const translated = await translateFields(data, fieldsToTranslate, 'fr');
  plytixData.attributes._french_translated = true;
  // ... apply translations
}
```

### 2. Rate Limiting
Add delays between translations to avoid hitting API limits:

```javascript
await new Promise(resolve => setTimeout(resolve, 250)); // 250ms delay
```

### 3. Error Handling
The translation functions are designed to return the original text if translation fails, ensuring your workflow doesn't break.

### 4. Batch Processing
For large product catalogs, consider:
- Processing in smaller batches
- Using LibreTranslate (self-hosted) for unlimited translations
- Caching translations to avoid re-translating

---

## Troubleshooting

### Issue: "Translation quota exceeded"
**Solution:** Switch to LibreTranslate or wait for the daily quota to reset (MyMemory)

### Issue: "Translation returns original text"
**Solution:** Check the API response in the Code node execution logs

### Issue: "HTML tags are getting mangled"
**Solution:** Use `format: 'html'` in LibreTranslate or pre/post-process HTML:

```javascript
// Before translation: extract text from HTML
// After translation: restore HTML structure
```

### Issue: "Too slow"
**Solution:**
- Reduce the delay between translations
- Use batch translation (group multiple texts)
- Self-host LibreTranslate for better performance

---

## Next Steps

1. ✅ Create `carbon-workflow-fr.json` by copying the English version
2. ✅ Add the translation Code node after Plytix data fetch
3. ✅ Update Webflow collection IDs for French products
4. ✅ Test with a single product
5. ✅ Deploy and monitor

## Questions?

- MyMemory API Docs: https://mymemory.translated.net/doc/spec.php
- LibreTranslate Docs: https://libretranslate.com/docs
- n8n Code Node Docs: https://docs.n8n.io/code-examples/

