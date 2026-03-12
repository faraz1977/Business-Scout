const SOCIAL_DOMAINS = {
  facebook: ["facebook.com"],
  x: ["x.com", "twitter.com"],
  linkedin: ["linkedin.com"],
  instagram: ["instagram.com"]
};

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function pickFirstContent(selectors) {
  for (const selector of selectors) {
    const node = document.querySelector(selector);
    const content =
      node?.getAttribute("content")?.trim() ||
      node?.getAttribute("href")?.trim() ||
      node?.textContent?.trim();

    if (content) {
      return content;
    }
  }

  return "";
}

function toAbsoluteUrl(value) {
  if (!value) {
    return "";
  }

  try {
    return new URL(value, location.href).href;
  } catch {
    return "";
  }
}

function splitTitleSegments(value) {
  const clean = cleanText(value);

  if (!clean) {
    return [];
  }

  const segments = clean
    .split(/[|\-–:]/)
    .map((part) => cleanText(part))
    .filter(Boolean);

  return [clean, ...segments];
}

function hostnameRoot() {
  return location.hostname.replace(/^www\./, "").split(".")[0].toLowerCase();
}

function prettifyHostnameName() {
  const root = hostnameRoot();
  return root ? root.charAt(0).toUpperCase() + root.slice(1) : "Unknown business";
}

function scoreNameCandidate(candidate, source) {
  const clean = cleanText(candidate);

  if (!clean) {
    return -100;
  }

  const wordCount = clean.split(/\s+/).length;
  const normalized = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
  const root = hostnameRoot();
  let score = 0;

  if (clean.length >= 2 && clean.length <= 34) {
    score += 4;
  }

  if (wordCount >= 1 && wordCount <= 4) {
    score += 4;
  }

  if (wordCount > 6) {
    score -= 6;
  }

  if (normalized && (normalized.includes(root) || root.includes(normalized))) {
    score += 10;
  }

  if (/home|welcome|official site|learn more/i.test(clean)) {
    score -= 4;
  }

  if (source === "site_name") {
    score += 8;
  } else if (source === "app_name") {
    score += 6;
  } else if (source === "logo_alt") {
    score += 5;
  } else if (source === "h1") {
    score += 4;
  } else if (source === "og_title") {
    score += 2;
  }

  return score;
}

function extractBusinessName() {
  const candidates = [];
  const pushCandidates = (values, source) => {
    for (const value of values) {
      for (const candidate of splitTitleSegments(value)) {
        if (candidate) {
          candidates.push({ text: candidate, source, score: scoreNameCandidate(candidate, source) });
        }
      }
    }
  };

  pushCandidates([pickFirstContent(['meta[property="og:site_name"]'])], "site_name");
  pushCandidates([pickFirstContent(['meta[name="application-name"]'])], "app_name");
  pushCandidates([document.querySelector("header h1, main h1, h1")?.textContent], "h1");
  pushCandidates(
    [pickFirstContent(['meta[property="og:title"]', 'meta[name="twitter:title"]']), document.title],
    "og_title"
  );
  pushCandidates(
    Array.from(document.images)
      .map((img) => img.getAttribute("alt"))
      .filter((alt) => /logo|brand/i.test(alt || "")),
    "logo_alt"
  );

  const best = candidates.sort((left, right) => right.score - left.score)[0];

  if (!best || best.score < 8) {
    return prettifyHostnameName();
  }

  return cleanText(best.text);
}

function extractDescriptionDetails() {
  const metaDescription = pickFirstContent([
      'meta[property="og:description"]',
      'meta[name="description"]',
      'meta[name="twitter:description"]'
    ]);

  if (metaDescription) {
    return { text: metaDescription, source: "meta" };
  }

  const pageCopy = cleanText(document.querySelector("main p, article p, p")?.textContent);

  if (pageCopy) {
    return { text: pageCopy, source: "content" };
  }

  return { text: "No business description was found on this page.", source: "scan" };
}

function scoreImage(img) {
  const clues = `${img.getAttribute("alt") || ""} ${img.getAttribute("class") || ""} ${img.getAttribute("id") || ""}`.toLowerCase();
  let score = 0;

  if (clues.includes("logo") || clues.includes("brand")) {
    score += 5;
  }

  const width = Number(img.getAttribute("width")) || img.naturalWidth || 0;
  const height = Number(img.getAttribute("height")) || img.naturalHeight || 0;

  if (width > 20 && height > 20) {
    score += 2;
  }

  if (width <= 400 && height <= 400) {
    score += 2;
  }

  return score;
}

function extractLogo() {
  // Prefer page images that look like brand marks, then fall back to metadata and icons.
  const inlineLogo = Array.from(document.images)
    .map((img) => ({ img, score: scoreImage(img) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)[0]?.img;

  const preferred =
    toAbsoluteUrl(inlineLogo?.currentSrc || inlineLogo?.src) ||
    toAbsoluteUrl(
      pickFirstContent([
        'meta[property="og:image"]',
        'meta[name="twitter:image"]',
        'link[rel="apple-touch-icon"]',
        'link[rel="icon"]',
        'link[rel="shortcut icon"]'
      ])
    ) ||
    toAbsoluteUrl(document.querySelector('link[rel~="icon"]')?.getAttribute("href")) ||
    "";

  return preferred;
}

function extractSocialLinks() {
  // Keep the first discovered profile URL for each supported social platform.
  const links = Array.from(document.querySelectorAll('a[href]')).map((anchor) => anchor.href.trim());
  const found = {};

  for (const [key, domains] of Object.entries(SOCIAL_DOMAINS)) {
    const match = links.find((href) => domains.some((domain) => href.includes(domain)));

    if (match) {
      found[key] = match;
    }
  }

  return found;
}

function collectBusinessData() {
  const description = extractDescriptionDetails();

  return {
    businessName: extractBusinessName(),
    description: description.text,
    descriptionSource: description.source,
    logo: extractLogo(),
    socials: extractSocialLinks(),
    url: location.href
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "SCRAPE_PAGE") {
    sendResponse(collectBusinessData());
    return true;
  }

  return false;
});