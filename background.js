chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage().catch((error) => {
    console.error("[GCT] 打开设置页失败：", error);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "GCT_OPEN_OPTIONS") {
    return;
  }

  chrome.runtime.openOptionsPage()
    .then(() => sendResponse({ ok: true }))
    .catch((error) => {
      console.error("[GCT] 打开设置页失败：", error);
      sendResponse({ ok: false, error: error.message });
    });

  return true;
});