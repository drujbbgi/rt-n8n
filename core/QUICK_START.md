# Quick Start: Add French Translation to Carbon Workflow

## 3-Step Setup

### Step 1: Copy the English Workflow File

```bash
cd /Users/andrewloloy/Desktop/dev/resintech/rt-n8n/core
cp carbon-workflow-en.json carbon-workflow-fr.json
```

### Step 2: Import Into n8n

1. Open n8n
2. Click "Import workflow"
3. Select `carbon-workflow-fr.json`
4. The workflow will be imported

### Step 3: Add Translation Node

In the n8n visual editor for `carbon-workflow-fr.json`:

1. **Find the node:** `GET Plytix Product by ID7` (or similar node that fetches Plytix data)

2. **Add a new Code node** right after it:
   - Click the **+** button after the Plytix GET node
   - Select **Code** node
   - Name it: **Translate Product to French**

3. **Paste this code** into the Code node:

```javascript
// ============================================
// TRANSLATE PRODUCT DATA TO FRENCH
// ============================================

async function translateText(text, targetLang = 'fr') {
  if (!text || typeof text !== 'string' || !text.trim()) return text;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLang}`;
    const response = await $http.get(url);
    return response?.responseData?.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error.message);
    return text;
  }
}

// Main processing
const items = $input.all();
const results = [];

for (const item of items) {
  const data = item.json;
  const plytix = data.data?.[0] || {};
  const attrs = plytix.attributes || {};

  // Translate important fields
  const toTranslate = {
    label: plytix.label,
    short_description: attrs.short_description,
    long_description: attrs.long_description,
    features: attrs.features,
    benefits: attrs.benefits,
    primary_applications: attrs.primary_applications,
    variation_name: attrs.variation_name,
    packaging_tooltip: attrs.packaging_tooltip,
  };

  // Perform translations
  for (const [key, value] of Object.entries(toTranslate)) {
    if (value) {
      const translated = await translateText(value, 'fr');

      if (key === 'label' && plytix.label) {
        plytix.label = translated;
      } else if (attrs[key]) {
        attrs[key] = translated;
      }

      // Small delay to avoid rate limits
      await new Promise(r => setTimeout(r, 200));
    }
  }

  results.push({ json: data });
}

return results;
```

4. **Connect the nodes:**
   - The Plytix GET node → Translate node → Next node (hasFieldChange or similar)

5. **Save** the workflow

### Step 4: Test

1. Click **Execute Workflow** (or use the trigger)
2. Check the output of the "Translate Product to French" node
3. Verify translations appear in French
4. Check that data flows to Webflow correctly

---

## Example: Where to Add Translation Node

**Before (English workflow):**
```
[GET Plytix Product] → [hasFieldChange] → [Webflow Update]
```

**After (French workflow):**
```
[GET Plytix Product] → [Translate to French] → [hasFieldChange] → [Webflow Update]
```

---

## Visual Guide

```
┌─────────────────────────┐
│ GET Plytix Product by ID│
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐  ← ADD THIS NODE
│ Translate Product to FR │
│    (Code Node)          │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ hasFieldChange          │
│ Plytix-Webflow6        │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Update Webflow          │
└─────────────────────────┘
```

---

## Important Notes

### API Limits
- **MyMemory Free:** 5,000 characters/day
- For production: Consider self-hosting **LibreTranslate** (unlimited)

### Fields Translated
✅ Product names and descriptions
✅ Features and benefits
✅ Applications and contaminants (descriptive text)
✅ Variation names
✅ Packaging information

❌ SKUs, IDs, technical codes
❌ Numbers, booleans
❌ URLs, images

### Performance
- Each product takes ~2-5 seconds to translate (includes delays to avoid rate limits)
- For 100 products: ~5-10 minutes
- Optimize by batching or using LibreTranslate

---

## Alternative: Use LibreTranslate (Unlimited)

**For unlimited, faster translations:**

1. **Self-host LibreTranslate:**
```bash
docker run -ti --rm -p 5000:5000 libretranslate/libretranslate
```

2. **Replace the translateText function** with:
```javascript
async function translateText(text, targetLang = 'fr') {
  if (!text || typeof text !== 'string' || !text.trim()) return text;

  try {
    const url = 'http://localhost:5000/translate'; // or https://libretranslate.com
    const response = await $http.post(url, {
      q: text,
      source: 'en',
      target: targetLang,
      format: 'text'
    });
    return response?.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error.message);
    return text;
  }
}
```

---

## Need Help?

1. **Check the detailed guide:** `TRANSLATION_SETUP_GUIDE.md`
2. **Review translation code:** `translate-code-node.js`
3. **Use the translation service workflow:** `translation-service.json` (advanced)

---

## You're Done! 🎉

Your French workflow is ready. Products fetched from Plytix will now be automatically translated to French before being sent to Webflow.
