async function returnToCabinet(gameTab, originTabId) {
  const tabs = await chrome.tabs.query({ windowId: gameTab.windowId });
  const originTab = tabs.find(
    (tab) => tab.id === originTabId && tab.id !== gameTab.id,
  );
  const fallbackTab = tabs
    .filter((tab) => tab.id !== gameTab.id)
    .sort((first, second) => first.index - second.index)[0];
  const returnTab = originTab ?? fallbackTab;

  if (returnTab) {
    await chrome.tabs.update(returnTab.id, { active: true });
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

  returnToCabinet(sender.tab, message.originTabId).then(
    () => sendResponse({ ok: true }),
    () => sendResponse({ ok: false }),
  );
  return true;
});
