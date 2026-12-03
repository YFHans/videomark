chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "videomark:command" || !sender.tab?.id) return;
  chrome.tabs.sendMessage(sender.tab.id, message).then(sendResponse).catch(() => sendResponse({ ok: false }));
  return true;
});
