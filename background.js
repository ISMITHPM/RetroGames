async function returnToCabinet(gameTab) {
  const tabs = await chrome.tabs.query({ windowId: gameTab.windowId });
  const fallbackTab = tabs.find((tab) => tab.id !== gameTab.id);

  if (fallbackTab) {
    await chrome.tabs.update(fallbackTab.id, { active: true });
  } else {
    await chrome.tabs.create({ windowId: gameTab.windowId, active: true });
  }

  await chrome.tabs.remove(gameTab.id);
  await chrome.action.openPopup({ windowId: gameTab.windowId });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "retro-games:return-to-cabinet") return false;
  if (!sender.tab?.id || sender.tab.windowId === undefined) {
    sendResponse({ ok: false });
    return false;
  }

  returnToCabinet(sender.tab).then(
    () => sendResponse({ ok: true }),
    () => sendResponse({ ok: false }),
  );
  return true;
});
