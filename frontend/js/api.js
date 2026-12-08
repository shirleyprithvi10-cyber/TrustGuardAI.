// ==========================================================
// TrustGuard AI - API layer
// ----------------------------------------------------------
// Pages call analyzeMessage() / checkUrl(). Where the answer
// comes from is decided HERE, so pages never need to change.
// ==========================================================

const TRUSTGUARD_CONFIG = {
  USE_DEMO_MODE: true,                    // Stage 6 will change this to false
  API_BASE_URL: "http://localhost:8080"   // Spring Boot server (built in Stage 3)
};

// Used only when USE_DEMO_MODE is false (after the backend exists).
async function callBackend(path, body) {
  const response = await fetch(TRUSTGUARD_CONFIG.API_BASE_URL + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    throw new Error("The analysis service returned an error. Please try again.");
  }
  return response.json();
}

async function analyzeMessage(text) {
  if (TRUSTGUARD_CONFIG.USE_DEMO_MODE) return DemoEngine.analyzeMessage(text);
  return callBackend("/api/analyze", { text });
}

async function checkUrl(url) {
  if (TRUSTGUARD_CONFIG.USE_DEMO_MODE) return DemoEngine.analyzeUrl(url);
  return callBackend("/api/url-check", { url });
}

// Shows or hides the "Demo mode" banner on tool pages.
function renderModeBanner(element) {
  if (!element) return;
  if (TRUSTGUARD_CONFIG.USE_DEMO_MODE) {
    element.textContent =
      "Demo mode is ON: results come from transparent, rule-based checks that run inside your browser. " +
      "A trained machine-learning model will be connected in a later stage.";
  } else {
    element.classList.add("hidden");
  }
}

// Keeps the latest report in THIS browser tab only (never sent anywhere).
const ReportStore = {
  KEY: "trustguard:lastReport",
  save(result) {
    try { sessionStorage.setItem(this.KEY, JSON.stringify(result)); }
    catch (e) { console.warn("Could not save the report in this browser tab."); }
  },
  load() {
    try {
      const raw = sessionStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },
  clear() {
    try { sessionStorage.removeItem(this.KEY); } catch (e) { /* ignore */ }
  }
};