const panelPorts = new Set();
const tabSnapshots = new Map();

function canInspectUrl(url) {
  return Boolean(url && /^https?:/i.test(url));
}

async function updateSidePanelForTab(tabId, url) {
  await chrome.sidePanel.setOptions({
    tabId,
    path: "sidepanel.html",
    enabled: canInspectUrl(url)
  });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab || null;
}

function buildFallbackPayload(tab) {
  return {
    businessName: canInspectUrl(tab?.url) ? "Scanning current website..." : "Unsupported page",
    description: canInspectUrl(tab?.url)
      ? "Business Scout is reading the current tab metadata and link graph."
      : "Chrome internal pages and extension pages cannot be inspected. Open a public website tab instead.",
    logo: "",
    socials: {},
    url: tab?.url || ""
  };
}

function broadcast(payload) {
  for (const port of panelPorts) {
    try {
      port.postMessage({ type: "PAGE_DATA", payload });
    } catch {
      panelPorts.delete(port);
    }
  }
}

async function scrapeTab(tab) {
  if (!tab?.id) {
    return;
  }

  // Toggle the side panel per tab so unsupported pages disable immediately.
  await updateSidePanelForTab(tab.id, tab.url || "");

  if (!canInspectUrl(tab.url)) {
    broadcast(buildFallbackPayload(tab));
    return;
  }

  try {
    const payload = await chrome.tabs.sendMessage(tab.id, { type: "SCRAPE_PAGE" });
    tabSnapshots.set(tab.id, payload);
    broadcast(payload);
  } catch {
    broadcast(buildFallbackPayload(tab));
  }
}

async function refreshActiveTab() {
  const activeTab = await getActiveTab();

  if (!activeTab) {
    return;
  }

  const snapshot = tabSnapshots.get(activeTab.id);

  if (snapshot && snapshot.url === activeTab.url) {
    broadcast(snapshot);
  }

  await scrapeTab(activeTab);
}

chrome.runtime.onInstalled.addListener(async () => {
  const activeTab = await getActiveTab();

  if (activeTab?.id) {
    await updateSidePanelForTab(activeTab.id, activeTab.url || "");
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "business-scout-sidepanel") {
    return;
  }

  panelPorts.add(port);

  port.onMessage.addListener((message) => {
    if (message?.type === "SIDEPANEL_READY") {
      refreshActiveTab();
    }
  });

  port.onDisconnect.addListener(() => {
    panelPorts.delete(port);
  });
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  await scrapeTab(tab);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === "loading" || changeInfo.url) {
    await updateSidePanelForTab(tabId, changeInfo.url || tab.url || "");
  }

  if (changeInfo.status === "complete") {
    await scrapeTab(tab);
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    return;
  }

  await refreshActiveTab();
});