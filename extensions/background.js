let activeCourse = null;
let trackingStartedAt = null;
let updateInProgress = false;

let browserFocused = true;
let userIdleState = "active";

const API_URL = "http://localhost:3000/api/extension";
async function getToken() {
  const result = await chrome.storage.local.get("extensionToken");
  const token = result.extensionToken;

  if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
    await chrome.storage.local.remove("extensionToken");
    return null;
  }

  return token;
}

// Save and restore tracking information
async function getTrackingState() {
  const result = await chrome.storage.local.get("trackingState");
  return result.trackingState || null;
}

async function setTrackingState(state) {
  await chrome.storage.local.set({ trackingState: state });
}

// Fetch saved courses
async function syncCourses() {
  const token = await getToken();

  if (!token) {
    await chrome.storage.local.set({ savedCourses: [] });
    return [];
  }

  try {
    const response = await fetch(`${API_URL}/courses`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();

    await chrome.storage.local.set({
      savedCourses: data.courses || [],
    });

    return data.courses || [];
  } catch (error) {
    console.error("Course sync error:", error);
    return null;
  }
}

// Find a saved course matching the current website
function findMatchingCourse(url, courses) {
  try {
    const currentUrl = new URL(url);

    return courses.find((course) => {
      const courseUrl = new URL(course.url);
      return currentUrl.origin === courseUrl.origin;
    }) || null;
  } catch {
    return null;
  }
}

// Upload one activity event
async function uploadActivity(event) {
  const token = await getToken();

  if (!token) return false;

  try {
    const response = await fetch(`${API_URL}/activity`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(event),
    });

    if (!response.ok) {
      console.error("Activity upload failed:", await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error("Activity upload error:", error);
    return false;
  }
}

// Keep unsent events until the server confirms them
// Keep unsent events until the server confirms them
async function flushPendingEvents() {
  const result = await chrome.storage.local.get("pendingEvents");
  const pendingEvents = result.pendingEvents || [];

  const remainingEvents = [];

  for (const event of pendingEvents) {
    const uploaded = await uploadActivity(event);

    if (!uploaded) {
      remainingEvents.push(event);
    }
  }

  await chrome.storage.local.set({
    pendingEvents: remainingEvents,
  });
}

// Save elapsed time as a stable event
async function saveElapsedTime() {
  const state = await getTrackingState();

  if (!state || !state.startedAt) return;

  const elapsedSeconds = Math.floor(
    (Date.now() - state.startedAt) / 1000
  );

  if (elapsedSeconds < 1) return;

  const seconds = Math.min(elapsedSeconds, 120);

  const event = {
    eventId: crypto.randomUUID(),
    courseId: state.courseId,
    seconds,
    date: new Date(state.startedAt).toISOString().slice(0, 10),
  };

  const result = await chrome.storage.local.get([
    "pendingEvents",
    "learningActivity",
    "savedCourses",
  ]);

  const pendingEvents = result.pendingEvents || [];
  const learningActivity = result.learningActivity || {};
  const savedCourses = result.savedCourses || [];

  pendingEvents.push(event);

  const course = savedCourses.find(
    (item) => item.id === state.courseId
  );

  const previousActivity = learningActivity[state.courseId] || {
    seconds: 0,
    title: course?.title || "Learning course",
  };

  learningActivity[state.courseId] = {
    ...previousActivity,
    seconds: previousActivity.seconds + seconds,
  };

  await chrome.storage.local.set({
    pendingEvents,
    learningActivity,
    trackingState: {
      ...state,
      startedAt: state.startedAt + seconds * 1000,
    },
  });

  await flushPendingEvents();
}

// Update the current tracking session
async function updateTracking() {
  if (updateInProgress) return;

  updateInProgress = true;

  try {
    await saveElapsedTime();

    activeCourse = null;
    trackingStartedAt = null;

    if (!browserFocused || userIdleState !== "active") {
      await setTrackingState(null);
      return;
    }

    const tabs = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });

    const tab = tabs[0];

    if (!tab?.url || !tab.url.startsWith("http")) {
      await setTrackingState(null);
      return;
    }

    const result = await chrome.storage.local.get("savedCourses");
    const courses = result.savedCourses || [];

    const matchingCourse = findMatchingCourse(tab.url, courses);

    if (!matchingCourse) {
      await setTrackingState(null);
      return;
    }

    const previousState = await getTrackingState();

    if (previousState?.courseId === matchingCourse.id) {
      return;
    }

    activeCourse = matchingCourse;
    trackingStartedAt = Date.now();

    await setTrackingState({
      courseId: matchingCourse.id,
      startedAt: Date.now(),
    });

  } catch (error) {
    console.error("Tracking update error:", error);
  } finally {
    updateInProgress = false;
  }
}

// Browser tab events
chrome.tabs.onActivated.addListener(updateTracking);

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.status === "complete") {
    updateTracking();
  }
});

// Browser focus
chrome.windows.onFocusChanged.addListener((windowId) => {
  browserFocused =
    windowId !== chrome.windows.WINDOW_ID_NONE;

  updateTracking();
});

// Detect inactivity
chrome.idle.setDetectionInterval(60);

chrome.idle.onStateChanged.addListener((state) => {
  userIdleState = state;
  updateTracking();
});

// Periodic alarms
chrome.alarms.create("learningTracker", {
  periodInMinutes: 1,
});

chrome.alarms.create("courseSync", {
  periodInMinutes: 5,
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "learningTracker") {
    await saveElapsedTime();
    await flushPendingEvents();
  }

  if (alarm.name === "courseSync") {
    const courses = await syncCourses();

    if (courses !== null) {
      await updateTracking();
    }
  }
});

// Extension connection changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.extensionToken) {
    syncCourses().then(updateTracking);
  }
});

// Restore tracking after Chrome starts
chrome.runtime.onStartup.addListener(async () => {
  await syncCourses();
  await flushPendingEvents();
  await updateTracking();
});

// Initialize extension
chrome.runtime.onInstalled.addListener(async () => {
  await syncCourses();
  await flushPendingEvents();
  await updateTracking();
});