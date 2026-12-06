const ACTIVE = "ACTIVE";
const PINNED = "PINNED";
const PLAYING_AUDIO = "PLAYING_AUDIO";
const DISCARDED = "DISCARDED";
const RECENTLY_USED = "RECENTLY_USED";
const INACTIVE = "INACTIVE";
const ALARM_NAME = "checkInactiveTabs";
const GET_SETTINGS = "GET_SETTINGS";
const SAVE_SETTINGS = "SAVE_SETTINGS";

const DEFAULT_SETTINGS = {
  enabled: true,
  inactiveMinutes: 2,
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: 1,
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: 1,
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    discardInactiveTabs();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === GET_SETTINGS) {
    getSettings().then(sendResponse);
    return true;
  }

  if (message.type === SAVE_SETTINGS) {
    saveSettings(message.settings)
      .then(() => sendResponse({ success: true }))
      .catch((error) => {
        sendResponse({
          success: false,
          error: error.message,
        });
      });
    return true;
  }
});

function isEligibleForDiscard(tab, inactiveMinute) {
  if (tab.active) {
    return false;
  }
  if (tab.pinned) {
    return false;
  }
  if (tab.audible) {
    return false;
  }
  if (tab.discarded) {
    return false;
  }

  const inactiveTime = Date.now() - tab.lastAccessed;
  const threshold = inactiveMinute * 60 * 1000;
  return inactiveTime >= threshold;
}

async function detectInactiveTabs(inactiveMinutes) {
  const tabs = await chrome.tabs.query({});
  const inactiveTabs = [];
  for (const tab of tabs) {
    if (isEligibleForDiscard(tab, inactiveMinutes)) {
      inactiveTabs.push(tab);
    }
  }

  console.log("Inactive tabs:", inactiveTabs);
  return inactiveTabs;
}

async function discardTab(tabId, inactiveMinutes) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!isEligibleForDiscard(tab, inactiveMinutes)) {
      return false;
    }

    const discardedTab = await chrome.tabs.discard(tabId);
    return discardedTab !== null;
  } catch (error) {
    console.log(`Failed to discard tab ${tabId}: `, error);
    return false;
  }
}

async function discardInactiveTabs() {
  const settings = await getSettings();
  if (!settings.enabled) return;
  const inactiveTabs = await detectInactiveTabs(settings.inactiveMinutes);
  let discardedCount = 0;
  let failCount = 0;
  for (const tab of inactiveTabs) {
    const success = await discardTab(tab.id, settings.inactiveMinutes);
    if (success) {
      discardedCount++;
    } else {
      failCount++;
    }
  }
  console.log("Discard fail: ", failCount);
  console.log("Discarded tabs:", discardedCount);
}

// get settings
async function getSettings() {
  const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return settings;
}

async function saveSettings(settings) {
  await chrome.storage.local.set(settings);
}
