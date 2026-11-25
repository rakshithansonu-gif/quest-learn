function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes} min`;
}

async function loadActivity() {
  const result = await chrome.storage.local.get("learningActivity");

  const activity = result.learningActivity || {};
  const websites = Object.values(activity);

  const totalSeconds = websites.reduce(
    (total, site) => total + site.seconds,
    0
  );

  document.getElementById("totalTime").textContent =
    formatTime(totalSeconds);

  document.getElementById("websiteCount").textContent =
    `${websites.length} websites`;

  document.getElementById("status").textContent =
    websites.length > 0
      ? "Activity recorded locally"
      : "No activity recorded yet";
}

document
  .getElementById("refresh")
  .addEventListener("click", loadActivity);

loadActivity();