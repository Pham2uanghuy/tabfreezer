const enableInput = document.getElementById("enabled");
const inactiveMinutesInput = document.getElementById("inactiveMinutes");
const saveButton = document.getElementById("saveButton");
const statusMessage = document.getElementById("statusMessage");

async function loadSettings() {
  const settings = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
  enableInput.checked = settings.enabled;
  inactiveMinutesInput.value = settings.inactiveMinutes;
}
function showMessage(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
}

async function saveSettings() {
  const settings = {
    enabled: enableInput.checked,
    inactiveMinutes: Number(inactiveMinutesInput.value),
  };

  if (
    !Number.isInteger(settings.inactiveMinutes) ||
    settings.inactiveMinutes < 1 ||
    settings.inactiveMinutes > 1440
  ) {
    showMessage("Inactive time must be between 1 and 1440 minutes", "error");
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: "SAVE_SETTINGS",
      settings,
    });

    if (response.success) {
      showMessage("Settings saved successfully", "success");
    } else {
      showMessage("Failed to save settings", "error");
    }
  } catch (error) {
    showMessage("Failed to communicate with background script", "error");
  }
}

saveButton.addEventListener("click", saveSettings);

loadSettings();
