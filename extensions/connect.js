const connectButton = document.getElementById("connect");
const status = document.getElementById("connectionStatus");
const tokenInput = document.getElementById("tokenInput");

connectButton.addEventListener("click", async () => {
  const token = tokenInput.value.trim();

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    status.textContent = "Invalid token. Please generate a fresh token from Quest Learn.";
    return;
  }

  try {
    await chrome.storage.local.set({
      extensionToken: token,
    });

    status.textContent = "Token saved. Connecting...";

    const response = await fetch(
      "http://localhost:3000/api/extension/courses",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Server rejected the connection.");
    }

    status.textContent = "Connected to Quest Learn successfully!";
    tokenInput.value = "";
  } catch (error) {
    status.textContent = "Connection failed. Check your token and server.";
    console.error(error);
  }
});