importScripts("settings.js", "cache.js", "translators/api.js");

async function translateWithApi(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("待翻译文本不能为空");
  }

  const settings = await globalThis.GCT.settings.get();

  if (settings.provider !== "openai-compatible") {
    throw new Error("请先在设置页选择自定义 API，并保存配置");
  }

  const endpoint =
    globalThis.GCT.apiTranslator.buildEndpoint(settings.endpoint);

  const hasPermission = await chrome.permissions.contains({
    origins: [`https://${endpoint.hostname}/*`],
  });

  if (!hasPermission) {
    throw new Error("请先在设置页测试连接，授权访问当前 API 域名");
  }

  const cacheScope = [
    "openai-compatible",
    endpoint.href,
    settings.model.trim(),
  ];

  const cachedText = await globalThis.GCT.cache
    .get(text, cacheScope)
    .catch((error) => {
      console.warn("[GCT] API 缓存读取失败：", error);
      return null;
    });

  if (cachedText !== null) {
    console.log("[GCT] API 缓存命中");
    return cachedText;
  }

  console.log("[GCT] API 缓存未命中，开始请求");

  const translatedText =
    await globalThis.GCT.apiTranslator.translate(text, settings);

  try {
    await globalThis.GCT.cache.set(text, translatedText, cacheScope);
  } catch (error) {
    console.warn("[GCT] API 缓存写入失败：", error);
  }

  return translatedText;
}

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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "GCT_TRANSLATE_API") {
    return;
  }

  translateWithApi(message.text)
    .then((translatedText) => {
      sendResponse({
        ok: true,
        translatedText,
      });
    })
    .catch((error) => {
      console.error("[GCT] 后台 API 翻译失败：", error);

      sendResponse({
        ok: false,
        error:
          error.name === "TimeoutError"
            ? "API 请求超时，请重试"
            : error.message,
      });
    });

  return true;
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "GCT_GET_PROVIDER") {
    return;
  }

  globalThis.GCT.settings.get()
    .then((settings) => {
      sendResponse({ ok: true, provider: settings.provider });
    })
    .catch((error) => {
      sendResponse({ ok: false, error: error.message });
    });

  return true;
});
