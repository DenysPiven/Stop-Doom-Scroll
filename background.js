// After install or reload of the extension, refresh open tabs on covered sites
// so the new content scripts take effect without manual page refreshes.
const COVERED = [
  "*://*.tiktok.com/*",
  "*://*.youtube.com/*",
  "*://*.instagram.com/*",
  "*://*.facebook.com/*",
  "*://*.threads.net/*",
  "*://*.threads.com/*",
];

// Same as the static Shorts redirect, but passes the video id so the block
// screen can let the user's own Shorts through. Dynamic because a substitution
// needs the absolute extension URL.
const SHORTS_GATE_RULE = {
  id: 1,
  priority: 2,
  action: {
    type: "redirect",
    redirect: {
      regexSubstitution: `${chrome.runtime.getURL("blocked.html")}?what=shorts&v=\\2`,
    },
  },
  condition: {
    // Kept simple: Chrome rejects patterns over 2 KB compiled. The block screen
    // validates the id. The trailing ".*" drops the rest of the URL, which would
    // otherwise be appended to the substitution.
    regexFilter: "^https?://([a-z0-9-]+\\.)?youtube\\.com/shorts/([a-z0-9_-]+).*",
    resourceTypes: ["main_frame"],
  },
};

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [SHORTS_GATE_RULE.id],
    addRules: [SHORTS_GATE_RULE],
  });
  const tabs = await chrome.tabs.query({ url: COVERED });
  for (const tab of tabs) {
    chrome.tabs.reload(tab.id).catch(() => {});
  }
});
