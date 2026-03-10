chrome.runtime.onInstalled.addListener(() => {
  console.log("LDB Extension Installed");
});

chrome.runtime.onMessage.addListener((msg) => {
  console.log("BG RECEIVED:", msg);
});
