// ==========================================================
// Report page: reads the stored result and draws the report
// ==========================================================

const RISK_COLORS = { HIGH: "#D62839", MEDIUM: "#E67700", LOW: "#2E9E5B" };
const RISK_LABELS = { HIGH: "HIGH RISK", MEDIUM: "MEDIUM RISK", LOW: "LOW RISK" };
const RISK_ICONS = { HIGH: "\u26A0", MEDIUM: "\u26A0", LOW: "\u2139" };
const STRENGTH_LABELS = { strong: "Strong signal", moderate: "Moderate signal", minor: "Minor signal" };

const $ = (id) => document.getElementById(id);

// Puts text in a box and wraps the suspicious phrases in <mark> (safely).
function renderHighlighted(container, text, phrases) {
  container.textContent = "";
  const escaped = (phrases || [])
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  if (!escaped.length) {
    container.textContent = text;
    return;
  }

  const regex = new RegExp(escaped.join("|"), "gi");
  let position = 0;
  for (const match of text.matchAll(regex)) {
    if (match.index > position) {
      container.appendChild(document.createTextNode(text.slice(position, match.index)));
    }
    const mark = document.createElement("mark");
    mark.className = "flag";
    mark.textContent = match[0];
    container.appendChild(mark);
    position = match.index + match[0].length;
  }
  if (position < text.length) {
    container.appendChild(document.createTextNode(text.slice(position)));
  }
}

function renderSigns(flags) {
  const list = $("signsList");
  list.textContent = "";

  if (!flags.length) {
    $("noSigns").classList.remove("hidden");
    return;
  }

  flags.forEach((flag) => {
    const card = document.createElement("div");
    card.className = "sign " + flag.strength;

    const head = document.createElement("div");
    head.className = "sign-head";
    const title = document.createElement("h3");
    title.textContent = flag.title;
    const tag = document.createElement("span");
    tag.className = "strength " + flag.strength;
    tag.textContent = STRENGTH_LABELS[flag.strength] || "Signal";
    head.append(title, tag);

    const explanation = document.createElement("p");
    explanation.textContent = flag.explanation;
    card.append(head, explanation);

    if (flag.phrases && flag.phrases.length) {
      const chips = document.createElement("div");
      chips.className = "phrase-chips";
      flag.phrases.forEach((phrase) => {
        const code = document.createElement("code");
        code.textContent = phrase;
        chips.appendChild(code);
      });
      card.appendChild(chips);
    }

    list.appendChild(card);
  });
}

function fillList(listId, items) {
  const list = $(listId);
  list.textContent = "";
  (items || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });
}

function drawGauge(score, level) {
  $("gaugeNum").textContent = score;
  if (typeof Chart === "undefined") return; // Chart.js needs internet; the number still shows

  new Chart($("gaugeChart"), {
    type: "doughnut",
    data: {
      datasets: [{
        data: [score, 100 - score],
        backgroundColor: [RISK_COLORS[level], "#e8d3b0"],
        borderWidth: 0
      }]
    },
    options: {
      cutout: "74%",
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
  });
}

function renderReport(report) {
  const level = RISK_COLORS[report.riskLevel] ? report.riskLevel : "MEDIUM";
  const isUrl = report.type === "url";

  const badge = $("riskBadge");
  badge.className = "risk-badge lg risk-" + level.toLowerCase();
  badge.textContent = RISK_ICONS[level] + " " + RISK_LABELS[level];

  $("summaryText").textContent = report.summary || "";
  $("categoryText").textContent = report.category || "Not available";
  $("typeText").textContent = isUrl
    ? "Web address (text only, never opened)"
    : "Message or email text";
  $("engineText").textContent = report.engineLabel || report.engine || "Not available";

  drawGauge(Number(report.riskScore) || 0, level);

  const flags = report.flags || [];
  const phrases = flags.flatMap((f) => f.phrases || []);

  $("inputTitle").textContent = isUrl
    ? "Web address analysed (shown as text, not a link)"
    : "Your message (suspicious phrases highlighted)";
  $("inputBox").classList.toggle("url", isUrl);
  renderHighlighted($("inputBox"), report.input || "", phrases);

  renderSigns(flags);
  fillList("recoList", report.recommendations);
  fillList("limitList", report.limitations);

  const keepNote =
    " This report is kept only in this browser tab's temporary storage and disappears when you " +
    "close the tab or press 'Clear report'.";
  $("privacyText").textContent = report.engine === "demo-rules"
    ? "In demo mode your text was analysed entirely inside your browser. Nothing was sent to any server." + keepNote
    : "Your text was sent over a secure connection to the TrustGuard backend for analysis. It is not stored by default and its content is not written to logs." + keepNote;

  const again = $("againBtn");
  again.textContent = isUrl ? "Check another URL" : "Analyse another message";
  again.href = isUrl ? "url-checker.html" : "analyze.html";
}

document.addEventListener("DOMContentLoaded", () => {
  const report = ReportStore.load();

  if (!report) {
    $("emptyState").classList.remove("hidden");
    return;
  }

  $("reportView").classList.remove("hidden");
  renderReport(report);

  $("clearReportBtn").addEventListener("click", () => {
    ReportStore.clear();
    window.location.href = "index.html";
  });
});