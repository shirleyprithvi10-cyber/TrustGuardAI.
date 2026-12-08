// ==========================================================
// TrustGuard AI - DEMO ENGINE (transparent rule-based analysis)
// ----------------------------------------------------------
// This is NOT a trained machine-learning model. It is a set of
// readable rules used until the real ML model is connected.
// Every result is labelled "demo-rules" so users are never misled.
// ==========================================================

const DemoEngine = (() => {
  "use strict";

  const ENGINE_LABEL =
    "Demo mode: transparent rule-based analysis (no trained ML model is connected yet)";
  const DISCLAIMER =
    "TrustGuard AI gives guidance, not guarantees. A low-risk result does not mean the content is verified or safe.";

  // ---------- Reference lists (short on purpose, easy to read) ----------
  const SUSPICIOUS_TLDS = [
    "xyz", "top", "click", "loan", "work", "gq", "tk", "ml", "cf", "ga",
    "icu", "buzz", "monster", "rest", "cyou", "sbs", "cam", "link"
  ];

  const SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "rb.gy",
    "is.gd", "ow.ly", "shorturl.at", "tiny.cc"
  ];

  const TWO_LEVEL_SUFFIXES = [
    "co.in", "ac.in", "gov.in", "org.in", "net.in", "nic.in", "edu.in",
    "res.in", "co.uk", "org.uk", "com.au"
  ];

  const SUSPICIOUS_WORDS = [
    "login", "signin", "verify", "update", "secure", "account", "kyc",
    "bonus", "free", "gift", "prize", "claim", "wallet", "confirm",
    "banking", "password", "suspend", "unlock", "reward", "refund"
  ];

  // A small demo list of well-known brands and their real domains.
  const BRANDS = [
    { name: "Amazon", tokens: ["amazon"], official: ["amazon.com", "amazon.in"] },
    { name: "Google", tokens: ["google"], official: ["google.com", "google.co.in"] },
    { name: "PayPal", tokens: ["paypal"], official: ["paypal.com"] },
    { name: "SBI", tokens: ["sbi", "onlinesbi"], official: ["sbi.co.in", "onlinesbi.sbi"] },
    { name: "HDFC Bank", tokens: ["hdfc", "hdfcbank"], official: ["hdfcbank.com"] },
    { name: "ICICI Bank", tokens: ["icici", "icicibank"], official: ["icicibank.com"] },
    { name: "Paytm", tokens: ["paytm"], official: ["paytm.com"] },
    { name: "PhonePe", tokens: ["phonepe"], official: ["phonepe.com"] },
    { name: "Flipkart", tokens: ["flipkart"], official: ["flipkart.com"] },
    { name: "Microsoft", tokens: ["microsoft"], official: ["microsoft.com", "live.com"] },
    { name: "Apple", tokens: ["apple", "icloud"], official: ["apple.com", "icloud.com"] },
    { name: "Netflix", tokens: ["netflix"], official: ["netflix.com"] },
    { name: "Facebook", tokens: ["facebook"], official: ["facebook.com"] },
    { name: "Instagram", tokens: ["instagram"], official: ["instagram.com"] },
    { name: "WhatsApp", tokens: ["whatsapp"], official: ["whatsapp.com"] }
  ];

  // ---------- Small helpers ----------
  function levelFromScore(score) {
    if (score >= 50) return "HIGH";
    if (score >= 20) return "MEDIUM";
    return "LOW";
  }

  function strengthFromWeight(weight) {
    if (weight >= 25) return "strong";
    if (weight >= 15) return "moderate";
    return "minor";
  }

  function uniqueCI(list) {
    const seen = new Set();
    const out = [];
    list.forEach((item) => {
      const key = item.toLowerCase();
      if (!seen.has(key)) { seen.add(key); out.push(item); }
    });
    return out;
  }

  // Number of single-character edits needed to turn a into b.
  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return dp[a.length][b.length];
  }

  // "www.shop.example.co.in" -> "example.co.in" (simplified)
  function registeredDomain(host) {
    const parts = host.split(".");
    if (parts.length <= 2) return host;
    const lastTwo = parts.slice(-2).join(".");
    if (TWO_LEVEL_SUFFIXES.includes(lastTwo)) return parts.slice(-3).join(".");
    return lastTwo;
  }

  // Turns look-alike characters back into letters: "amaz0n" -> "amazon"
  function lookalikeVariants(token) {
    const base = token
      .replace(/0/g, "o").replace(/3/g, "e").replace(/5/g, "s")
      .replace(/rn/g, "m").replace(/vv/g, "w");
    return [base.replace(/1/g, "l"), base.replace(/1/g, "i")];
  }

  function isNegatedBefore(text, index) {
    const before = text.slice(Math.max(0, index - 25), index).toLowerCase();
    return /\b(?:not|never|don'?t|do not|dont|won'?t|no one|nobody|avoid)\b/.test(before);
  }

  // ==========================================================
  //  URL INSPECTION (looks at the TEXT of the address only;
  //  the link is never opened or requested)
  // ==========================================================
  function inspectUrl(rawInput) {
    const raw = String(rawInput || "").trim();
    if (!raw) throw new Error("Please enter a web address.");

    const hasOtherScheme =
      /^(javascript|data|vbscript|file):/i.test(raw) ||
      (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw));
    if (hasOtherScheme) throw new Error("Only http and https web addresses can be checked.");

    const explicitScheme = /^https?:\/\//i.test(raw);
    let parsed;
    try {
      parsed = new URL(explicitScheme ? raw : "https://" + raw);
    } catch (e) {
      throw new Error("That does not look like a valid web address. Example: example.com/login");
    }

    const host = parsed.hostname.toLowerCase();
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[");
    if (!host || (!isIp && !host.includes("."))) {
      throw new Error("That does not look like a valid web address. Example: example.com/login");
    }

    const registered = isIp ? host : registeredDomain(host);
    const tld = host.split(".").pop();
    const hostTokens = isIp ? [] : host.split(/[.\-_]/).filter(Boolean);
    const pathAndQuery = (parsed.pathname + parsed.search).toLowerCase();

    const findings = [];
    function add(id, title, explanation, weight, phrases, category, tip) {
      findings.push({ id, title, explanation, weight, phrases: phrases || [], category: category || null, tip: tip || null });
    }

    // 1. Not encrypted
    if (explicitScheme && parsed.protocol === "http:") {
      add("http", "Connection is not encrypted (http)",
        "Genuine login and payment pages use https. Note that https alone does not prove a site is safe, but a missing one is a warning sign.",
        10, ["http://"], null, null);
    }

    // 2. IP address instead of a name
    if (isIp) {
      add("ip", "Uses a numeric IP address instead of a website name",
        "Real companies use proper names. Scam pages sometimes hide behind raw IP addresses.",
        30, [host], "Suspicious link", null);
    }

    // 3. Username/password part (user@site)
    if (parsed.username || parsed.password) {
      add("userinfo", "Contains an '@' that can disguise the real website",
        "Everything before the '@' is ignored by the browser. Scammers put a trusted name there to hide the real destination.",
        30, ["@"], "Phishing / brand impersonation", null);
    }

    // 4. Punycode (can disguise look-alike characters)
    if (host.includes("xn--")) {
      add("punycode", "Uses special international characters",
        "Some scammers use look-alike letters from other alphabets that appear identical to normal letters.",
        25, ["xn--"], "Phishing / brand impersonation", null);
    }

    // 5. Shortened link
    if (SHORTENERS.includes(host) || SHORTENERS.includes(registered)) {
      add("shortener", "Shortened link hides the real destination",
        "You cannot see where this link really leads. Scammers use short links to hide dangerous websites.",
        20, [host], "Hidden destination (shortened link)",
        "Do not open shortened links you did not expect. Ask the sender for the full address through another channel.");
    }

    // 6. Suspicious domain ending
    if (!isIp && SUSPICIOUS_TLDS.includes(tld)) {
      add("tld", "Unusual domain ending (." + tld + ")",
        "Some cheap or free domain endings are used far more often in scams. This alone does not make a site harmful, but treat it with extra care.",
        20, ["." + tld], "Suspicious link", null);
    }

    // 7. Brand names and look-alikes
    if (!isIp) {
      BRANDS.forEach((brand) => {
        if (brand.official.includes(registered)) return; // genuine domain

        const exact = brand.tokens.find((t) => hostTokens.includes(t));
        if (exact) {
          add("brand-" + brand.name, "Uses the name '" + brand.name + "' on an unrelated website",
            "The address contains '" + brand.name + "', but the real website is " + brand.official[0] +
            ". Scammers add trusted names to unrelated domains to look genuine.",
            35, [exact], "Phishing / brand impersonation",
            "Go to the real " + brand.name + " website by typing its address yourself or using its official app.");
          return;
        }

        for (const token of hostTokens) {
          for (const word of brand.tokens) {
            const swapped = token !== word && lookalikeVariants(token).includes(word);
            const typo = token.length >= 5 && word.length >= 6 && token !== word && levenshtein(token, word) === 1;
            if (swapped || typo) {
              add("lookalike-" + brand.name, "Looks like a misspelling of '" + word + "'",
                "'" + token + "' is almost the same as '" + word + "' but uses swapped or changed characters. Scammers register look-alike names to trick careless readers.",
                40, [token], "Phishing / brand impersonation",
                "Read the address letter by letter. Go to the real " + brand.name + " website yourself.");
              return;
            }
          }
        }
      });
    }

    // 8. Too many dots / hyphens / very long
    if (!isIp && host.split(".").length >= 5) {
      add("subdomains", "Unusually many sub-domains",
        "Very long chains of names are often used to bury the real domain at the end.",
        15, [], "Suspicious link", null);
    }
    if ((host.match(/-/g) || []).length >= 3) {
      add("hyphens", "Many hyphens in the domain name",
        "Scam domains often join words with hyphens, such as 'secure-bank-login-update'.",
        12, [], "Suspicious link", null);
    }
    if (raw.length > 100) {
      add("long", "Very long address",
        "Extremely long addresses can hide the important part from view.",
        8, [], null, null);
    }

    // 9. Pressure words in the address
    const haystack = host + pathAndQuery;
    const foundWords = SUSPICIOUS_WORDS.filter((w) => haystack.includes(w));
    if (foundWords.length >= 2) {
      add("keywords", "Several 'account action' words in the address",
        "Words like login, verify, update or claim are commonly packed into fake pages to look official.",
        12, foundWords, "Phishing link", null);
    }

    const score = Math.min(100, findings.reduce((sum, f) => sum + f.weight, 0));
    return { host, registered, score, findings };
  }

  // ==========================================================
  //  MESSAGE RULES
  // ==========================================================
  const MESSAGE_RULES = [
    {
      id: "urgency", title: "Urgency or pressure", weight: 15, category: null,
      explanation: "Scammers rush you so you don't have time to stop, think or check. Genuine organisations rarely demand instant action.",
      tip: "Slow down. Real organisations give you time to verify.",
      patterns: [/\b(?:urgent(?:ly)?|immediately|right away|act now|asap|last chance|final (?:notice|warning|reminder)|hurry|expires? (?:today|soon|tonight)|within \d+ ?(?:hours?|hrs?|minutes?|mins?)|today only|only \d+ (?:slots?|left))\b/gi]
    },
    {
      id: "account-threat", title: "Threat to your account or service", weight: 20, category: "Account suspension / KYC phishing",
      explanation: "Messages claiming your account, card or KYC will be blocked are meant to scare you into clicking or sharing details.",
      tip: "Banks and services don't block accounts over a text message. Check in their official app or call the number on your card.",
      patterns: [
        /\b(?:account|card|sim|kyc|wallet|service)\b[^.!?\n]{0,40}\b(?:blocked|suspended|deactivated|disabled|locked|frozen|closed|terminated)\b/gi,
        /\bkyc\b[^.!?\n]{0,30}\b(?:expired|expires|pending|incomplete|not updated)\b/gi
      ]
    },
    {
      id: "credentials", title: "Asks for OTP, PIN or private details", weight: 30, category: "OTP / credential theft",
      explanation: "No genuine bank or company will ask you to send an OTP, PIN, password or card details by message or call. An OTP is the key to your money.",
      tip: "Never share OTPs, PINs, passwords or card details with anyone, even if they sound official.",
      skipIfNegated: true,
      patterns: [/\b(?:share|send|give|tell|provide|enter|confirm|forward|reply with)\b[^.!?\n]{0,25}\b(?:otp|pin|cvv|password|passcode|card number|aadhaar|pan (?:number|card)|bank details|account number|upi pin)\b/gi]
    },
    {
      id: "verify", title: "Asks you to verify or update your details", weight: 15, category: "Phishing / account verification scam",
      explanation: "Fake 'verify your account' requests send you to look-alike pages that steal what you type.",
      tip: "Log in through the official app or by typing the website address yourself, never through a link in a message.",
      patterns: [/\b(?:verify|confirm|update|validate)\b[^.!?\n]{0,12}\b(?:account|identity|details|information|login|credentials|kyc)\b/gi]
    },
    {
      id: "prize", title: "Prize, lottery or reward claim", weight: 25, category: "Prize / lottery scam",
      explanation: "You cannot win a contest you never entered. These messages exist to collect your personal details or a 'fee'.",
      tip: "Ignore surprise prizes. Real winners are never asked for bank details or fees.",
      patterns: [/\b(?:congratulations?|you(?:'ve| have) won|you won|you have been selected|lucky (?:draw|winner|customer)|lottery|jackpot|claim your (?:prize|reward|gift|cashback)|free (?:gift|iphone|recharge))\b/gi]
    },
    {
      id: "fee", title: "Asks for an upfront fee", weight: 25, category: "Advance-fee / fake job scam",
      explanation: "Being asked to pay a fee before receiving a job, parcel, loan or prize is a classic scam pattern.",
      tip: "Never pay a fee to 'unlock' a job, prize, parcel or loan.",
      patterns: [
        /\b(?:registration|processing|redelivery|customs|clearance|advance|refundable) (?:fee|charges?|deposit|payment)\b/gi,
        /\bpay (?:a |an |the )?(?:small |nominal )?(?:fee|charges?)\b/gi
      ]
    },
    {
      id: "earnings", title: "Unrealistic earnings or returns", weight: 20, category: "Fake job / investment scam",
      explanation: "Promises of big, easy or guaranteed money are bait. Real jobs and investments never guarantee this.",
      tip: "If it sounds too good to be true, it is. Research any job or investment offer independently.",
      patterns: [
        /\b(?:earn|make|get)\b[^.!?\n]{0,15}(?:rs\.?|\u20B9|inr|\$)\s?[\d,]+[^.!?\n]{0,15}\b(?:daily|per day|a day|weekly|per week|every day)\b/gi,
        /\b(?:guaranteed (?:returns?|profit)|double your money|no experience (?:needed|required)|easy money)\b/gi
      ]
    },
    {
      id: "payment-method", title: "Unusual payment method", weight: 25, category: "Gift card / impersonation scam",
      explanation: "Gift cards, crypto and wire transfers are hard to trace or reverse, which is why scammers ask for them.",
      tip: "Never pay with gift cards or crypto because someone messaged you. Call the person on a number you already have.",
      patterns: [/\b(?:gift cards?|itunes cards?|google play cards?|bitcoin|crypto(?:currency)?|usdt|western union|wire transfer)\b/gi]
    },
    {
      id: "upi-request", title: "Asks you to approve a payment request", weight: 35, category: "UPI / payment-request scam",
      explanation: "Approving a 'request' and entering your PIN sends money OUT of your account. You never need a PIN to receive money.",
      tip: "Decline unexpected payment or collect requests. Receiving money never needs your PIN.",
      patterns: [
        /\b(?:accept|approve|authori[sz]e)\b[^.!?\n]{0,25}\b(?:request|collect)\b/gi,
        /\bcollect request\b/gi,
        /\benter (?:your )?(?:upi )?pin\b/gi
      ]
    },
    {
      id: "legal-threat", title: "Legal or police threats", weight: 25, category: "Authority impersonation / threat scam",
      explanation: "Scammers pretend to be police, courts or officials and threaten arrest to frighten you into paying.",
      tip: "Police, courts and government agencies never demand money or OTPs over messages or calls.",
      patterns: [/\b(?:arrest(?:ed)?|legal action|warrant|case (?:has been )?registered|court (?:notice|case)|digital arrest|police (?:case|complaint)|cbi|customs officer|narcotics)\b/gi]
    },
    {
      id: "secrecy", title: "Asks you to keep it secret", weight: 15, category: "Gift card / impersonation scam",
      explanation: "Secrecy stops you from asking family or friends who might spot the scam.",
      tip: "Talk to someone you trust before acting. Scams depend on secrecy.",
      patterns: [/\b(?:keep (?:this|it) (?:confidential|secret|private)|don'?t tell (?:anyone|anybody)|do not tell (?:anyone|anybody)|tell no one|between us)\b/gi]
    },
    {
      id: "greeting", title: "Generic greeting", weight: 8, category: null,
      explanation: "Companies that know you usually use your name. Mass scam messages use general greetings.",
      tip: null,
      patterns: [/\bdear (?:customer|user|sir\/madam|valued customer|account holder|winner|member)\b/gi]
    }
  ];

  const URL_IN_TEXT = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi;

  // ---------- Advice shown in reports ----------
  const ADVICE = {
    message: {
      HIGH: [
        "Do not click any links, reply, or call numbers given in this message.",
        "Never share OTPs, PINs, passwords or card details, and do not pay anything because of it.",
        "Contact the organisation through its official app, website or the number printed on your card to check.",
        "Block the sender. In India, report financial cyber fraud at cybercrime.gov.in or call 1930 (please confirm on the official portal)."
      ],
      MEDIUM: [
        "Be cautious: do not click links or share details until you have verified the sender.",
        "Check through a separate, trusted channel such as the official app or a number you already have.",
        "Ask a family member, friend or teacher to take a look if you are unsure."
      ],
      LOW: [
        "Few warning signs were found, but this does not verify the sender or the content.",
        "If the message asks for money, personal details or an action, confirm through an official channel first.",
        "When in doubt, do not click. Open the official app or website yourself."
      ]
    },
    url: {
      HIGH: [
        "Do not open this link.",
        "If you already opened it, do not enter any details or download anything, and change the password of any account you used there.",
        "Reach the real service by typing its official address yourself or using its official app.",
        "In India, report financial cyber fraud at cybercrime.gov.in or call 1930 (please confirm on the official portal)."
      ],
      MEDIUM: [
        "Avoid opening this link unless you can confirm who sent it.",
        "Type the official website address yourself instead of using the link.",
        "Be extra careful about entering passwords, OTPs or payment details."
      ],
      LOW: [
        "The address itself shows few warning signs, but this check cannot tell whether the page is safe.",
        "Make sure you know who sent the link before opening it.",
        "Never enter OTPs or PINs on a page you reached through a message."
      ]
    }
  };

  const SUMMARY = {
    HIGH: "Several strong warning signs were found. Treat this as a likely scam.",
    MEDIUM: "Some warning signs were found. Be careful and verify before you act.",
    LOW: "Few or no warning signs were found by our rules. This does not mean it is verified or safe."
  };

  const LIMITATIONS = {
    message: [
      "Demo rules recognise common English-language patterns only. New, regional-language or carefully written scams can be missed.",
      "The rules look at wording, not at who really sent the message.",
      "This analysis is not a substitute for checking with the organisation directly."
    ],
    url: [
      "Only the text of the web address is examined. The page itself is never opened or scanned.",
      "No threat-intelligence database is connected yet, so known malicious websites cannot be recognised by reputation.",
      "The brand list used for look-alike detection is a small demo list."
    ]
  };

  // ---------- Build the final result object ----------
  function buildResult(type, input, rawFlags) {
    const sorted = [...rawFlags].sort((a, b) => b.weight - a.weight);
    const riskScore = Math.min(100, sorted.reduce((sum, f) => sum + f.weight, 0));
    const riskLevel = levelFromScore(riskScore);

    const tally = {};
    sorted.forEach((f) => {
      if (f.category) tally[f.category] = (tally[f.category] || 0) + f.weight;
    });
    const topCategory = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];

    let category;
    if (riskLevel === "LOW") category = "No strong scam pattern identified";
    else category = topCategory || "General warning signs (no specific scam type)";

    const tips = sorted.map((f) => f.tip).filter(Boolean);
    const recommendations = [...new Set([...ADVICE[type][riskLevel], ...tips])].slice(0, 8);

    return {
      type,
      engine: "demo-rules",
      engineLabel: ENGINE_LABEL,
      input,
      riskLevel,
      riskScore,
      category,
      summary: SUMMARY[riskLevel],
      flags: sorted.map((f) => ({
        title: f.title,
        explanation: f.explanation,
        phrases: f.phrases,
        strength: strengthFromWeight(f.weight)
      })),
      recommendations,
      limitations: LIMITATIONS[type],
      disclaimer: DISCLAIMER,
      analysedAt: new Date().toISOString()
    };
  }

  // ==========================================================
  //  PUBLIC FUNCTIONS
  // ==========================================================
  function analyzeMessage(rawText) {
    const text = String(rawText || "");
    const flags = [];

    // 1. Wording rules
    MESSAGE_RULES.forEach((rule) => {
      const phrases = [];
      rule.patterns.forEach((pattern) => {
        for (const m of text.matchAll(pattern)) {
          if (rule.skipIfNegated && isNegatedBefore(text, m.index)) continue;
          phrases.push(m[0].trim());
        }
      });
      const unique = uniqueCI(phrases).slice(0, 3);
      if (unique.length) {
        flags.push({
          id: rule.id, title: rule.title, explanation: rule.explanation,
          weight: rule.weight, phrases: unique, category: rule.category, tip: rule.tip
        });
      }
    });

    // 2. Links inside the message (inspected as text only)
    const urls = (text.match(URL_IN_TEXT) || []).map((u) => u.replace(/[.,;:!?)\]]+$/, ""));
    const checked = [];
    urls.forEach((u) => {
      try { checked.push({ url: u, info: inspectUrl(u) }); } catch (e) { /* skip unreadable links */ }
    });

    if (checked.length) {
      const suspicious = checked.filter((c) => c.info.score >= 20);
      if (suspicious.length) {
        const titles = uniqueCI(suspicious.flatMap((c) => c.info.findings.map((f) => f.title))).slice(0, 4);
        flags.push({
          id: "link", title: "Suspicious link in the message",
          explanation: "This link shows warning signs: " + titles.join("; ") +
            ". Scam messages often send you to a fake website to steal your details.",
          weight: 25, phrases: suspicious.map((c) => c.url), category: "Phishing link",
          tip: "Do not open the link. Type the official website address yourself or use the official app."
        });
      } else {
        flags.push({
          id: "link", title: "Link in the message",
          explanation: "The message contains a link. Even when a link looks harmless, never tap links you did not expect.",
          weight: 10, phrases: checked.map((c) => c.url), category: null,
          tip: "If you want to check the link, paste it into the URL Checker instead of opening it."
        });
      }
    }

    return buildResult("message", text, flags);
  }

  function analyzeUrl(rawUrl) {
    const info = inspectUrl(rawUrl);
    return buildResult("url", String(rawUrl).trim(), info.findings);
  }

  return { analyzeMessage, analyzeUrl };
})();