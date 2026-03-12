const els = {
  siteUrl: document.getElementById("siteUrl"),
  businessName: document.getElementById("businessName"),
  businessHost: document.getElementById("businessHost"),
  businessDescription: document.getElementById("businessDescription"),
  businessLogo: document.getElementById("businessLogo"),
  logoFallback: document.getElementById("logoFallback"),
  intelSource: document.getElementById("intelSource"),
  intelSocials: document.getElementById("intelSocials"),
  socialSection: document.getElementById("socialSection"),
  socialCount: document.getElementById("socialCount"),
  socialGrid: document.getElementById("socialGrid"),
  socialLinkTemplate: document.getElementById("socialLinkTemplate"),
  copyButton: document.getElementById("copyButton")
};

const SOCIAL_META = {
  facebook: { label: "Facebook", glyph: "f" },
  x: { label: "X", glyph: "x" },
  linkedin: { label: "LinkedIn", glyph: "in" },
  instagram: { label: "Instagram", glyph: "ig" }
};

const state = {
  businessName: "Open a website to begin.",
  rawDescription:
    "Business Scout extracts company identity, description, brand image, and social channels directly from the current tab.",
  summary:
    "Business Scout extracts company identity, description, brand image, and social channels directly from the current tab.",
  logo: "",
  url: "",
  socials: {},
  descriptionSource: "ready"
};

let typingTimer = null;
let port = null;

function initialsFromName(name) {
  return String(name || "BS")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "BS";
}

function formatHost(url) {
  try {
    return new URL(url).host;
  } catch {
    return "Waiting for page…";
  }
}

function sentenceCase(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();

  if (!clean) {
    return "";
  }

  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function sourceLabel(source) {
  switch (source) {
    case "meta":
      return "Summary from metadata";
    case "content":
      return "Summary from page copy";
    default:
      return "Summary from live scan";
  }
}

function buildScoutBrief(data) {
  const host = formatHost(data.url);
  const description = sentenceCase(data.description || "No business description was found on this page.");
  const socialEntries = Object.entries(data.socials || {}).filter(([, value]) => Boolean(value));
  const socialSentence = socialEntries.length
    ? `Public brand signals include ${socialEntries
        .map(([key]) => (SOCIAL_META[key] || { label: key }).label)
        .join(", ")}.`
    : "No major social profile links were exposed on this page.";
  const logoSentence = data.logo
    ? "A brand image was detected and pinned for quick visual recognition."
    : "No clear logo asset was exposed, so the panel is using generated initials.";

  return `${data.businessName || "This business"} appears active on ${host}. ${description} ${socialSentence} ${logoSentence}`;
}

function typewriteText(target, text) {
  if (typingTimer) {
    window.clearInterval(typingTimer);
  }

  target.textContent = "";
  target.classList.add("typing");

  if (!text) {
    target.classList.remove("typing");
    return;
  }

  let index = 0;
  // Scale the typing speed so short and long descriptions both feel deliberate.
  const steps = Math.max(14, Math.min(26, Math.floor(text.length / 8)));
  const interval = Math.max(18, Math.min(38, 520 / steps));

  typingTimer = window.setInterval(() => {
    index += 1;
    target.textContent = text.slice(0, index);

    if (index >= text.length) {
      window.clearInterval(typingTimer);
      typingTimer = null;
      target.classList.remove("typing");
    }
  }, interval);
}

function renderLogo(name, logoUrl) {
  els.logoFallback.textContent = initialsFromName(name);

  if (!logoUrl) {
    els.businessLogo.hidden = true;
    els.businessLogo.removeAttribute("src");
    els.logoFallback.hidden = false;
    return;
  }

  els.businessLogo.src = logoUrl;
  els.businessLogo.onerror = () => {
    els.businessLogo.hidden = true;
    els.businessLogo.removeAttribute("src");
    els.logoFallback.hidden = false;
  };
  els.businessLogo.hidden = false;
  els.logoFallback.hidden = true;
}

function renderSocials(socials) {
  const entries = Object.entries(socials || {}).filter(([, value]) => Boolean(value));
  els.socialGrid.replaceChildren();

  if (!entries.length) {
    els.socialSection.hidden = true;
    els.socialCount.textContent = "0 links";
    return;
  }

  for (const [key, value] of entries) {
    const meta = SOCIAL_META[key] || { label: key, glyph: "?" };
    const fragment = els.socialLinkTemplate.content.cloneNode(true);
    const link = fragment.querySelector(".social-link");
    const icon = fragment.querySelector(".social-icon");
    const name = fragment.querySelector(".social-name");

    link.href = value;
    link.setAttribute("aria-label", meta.label);
    icon.textContent = meta.glyph;
    name.textContent = meta.label;
    els.socialGrid.appendChild(fragment);
  }

  els.socialCount.textContent = `${entries.length} link${entries.length === 1 ? "" : "s"}`;
  els.socialSection.hidden = false;
}

function renderData(nextState) {
  state.businessName = nextState.businessName || "Unknown business";
  state.rawDescription = nextState.description || "No business description was found on this page.";
  state.logo = nextState.logo || "";
  state.url = nextState.url || "";
  state.socials = nextState.socials || {};
  state.descriptionSource = nextState.descriptionSource || "scan";
  state.summary = buildScoutBrief({
    businessName: state.businessName,
    description: state.rawDescription,
    logo: state.logo,
    socials: state.socials,
    url: state.url
  });

  els.siteUrl.textContent = formatHost(state.url);
  els.businessName.textContent = state.businessName;
  els.businessHost.textContent = state.url ? `Live scan for ${formatHost(state.url)}` : "Open a website to analyze brand signals.";
  els.intelSource.textContent = sourceLabel(state.descriptionSource);
  els.intelSocials.textContent = `${Object.keys(state.socials).length} social${Object.keys(state.socials).length === 1 ? "" : "s"} detected`;
  renderLogo(state.businessName, state.logo);
  renderSocials(state.socials);
  typewriteText(els.businessDescription, state.summary);
}

function copyStateToClipboard() {
  const socialEntries = Object.entries(state.socials || {}).filter(([, value]) => Boolean(value));
  const lines = [
    `Business Name: ${state.businessName}`,
    `Website: ${state.url || "N/A"}`,
    `Scout Brief: ${state.summary}`,
    `Raw Description: ${state.rawDescription}`,
    `Logo: ${state.logo || "N/A"}`,
    socialEntries.length ? "Social Links:" : "Social Links: None found"
  ];

  for (const [key, value] of socialEntries) {
    lines.push(`- ${(SOCIAL_META[key] || { label: key }).label}: ${value}`);
  }

  return navigator.clipboard.writeText(lines.join("\n"));
}

function animateCopySuccess() {
  els.copyButton.classList.remove("is-success");
  window.setTimeout(() => {
    els.copyButton.classList.add("is-success");
    window.setTimeout(() => {
      els.copyButton.classList.remove("is-success");
    }, 1400);
  }, 10);
}

function bindCopyButton() {
  els.copyButton.addEventListener("click", async () => {
    try {
      await copyStateToClipboard();
      animateCopySuccess();
    } catch {
      els.copyButton.classList.remove("is-success");
    }
  });
}

function connectToBackground() {
  // Keep a live port open so the side panel refreshes as tabs change.
  port = chrome.runtime.connect({ name: "business-scout-sidepanel" });

  port.onMessage.addListener((message) => {
    if (message?.type === "PAGE_DATA") {
      renderData(message.payload || {});
    }
  });

  port.onDisconnect.addListener(() => {
    port = null;
    window.setTimeout(connectToBackground, 800);
  });

  port.postMessage({ type: "SIDEPANEL_READY" });
}

bindCopyButton();
connectToBackground();