const translationStatus = document.getElementById("translation-status");
const enableTranslationButton = document.getElementById("enable-translation");

const translationProvider =
  document.getElementById("translation-provider");

const apiSettings = document.getElementById("api-settings");

const apiEndpoint = document.getElementById("api-endpoint");
const apiKey = document.getElementById("api-key");
const apiModel = document.getElementById("api-model");
const saveSettingsButton = document.getElementById("save-settings");
const settingsStatus = document.getElementById("settings-status");

const testApiButton = document.getElementById("test-api");
const apiTestStatus = document.getElementById("api-test-status");

async function updateTranslationStatus() {
  try {
    const status =
      await globalThis.GCT.builtinTranslator.getAvailability();

    console.log("[GCT] 设置页翻译状态：", status);

    const needSetup = status === "downloadable" || status === "downloading";
    enableTranslationButton.hidden = !needSetup;

    const statusMessages = {
      available: "翻译功能已就绪。",
      downloadable: "需要首次启用，可能需要下载翻译资源。",
      downloading: "翻译资源正在下载，点击按钮查看进度",
      unavailable: "当前环境无法提供英文到中文的翻译。",
      unsupported: "当前设置页环境不支持浏览器内置翻译。",
    };

    translationStatus.textContent =
      statusMessages[status] ?? "无法识别当前翻译状态。";
  } catch (error) {
    console.error("[GCT] 设置页检测失败：", error);
    translationStatus.textContent = "检测失败，请刷新设置页重试。";
  }
}

function updateApiSettingsVisibility() {
  const usesApi = translationProvider.value === "openai-compatible";

  apiSettings.hidden = !usesApi;
  apiSettings.disabled = !usesApi;
}

async function restoreSettings() {
  translationProvider.disabled = true;
  apiSettings.disabled = true;

  try {
    const settings = await globalThis.GCT.settings.get();

    translationProvider.value = settings.provider;
    apiEndpoint.value = settings.endpoint;
    apiKey.value = settings.apiKey;
    apiModel.value = settings.model;

    updateApiSettingsVisibility();

    translationProvider.disabled = false;
    saveSettingsButton.disabled = false;
    settingsStatus.textContent = "";
  } catch (error) {
    console.error("[GCT] 读取配置失败：", error);
    settingsStatus.textContent = "读取配置失败，请刷新设置页重试。";
  }
}

enableTranslationButton.addEventListener("click", async () => {
  enableTranslationButton.disabled = true;
  translationStatus.textContent = "正在准备翻译资源，请保持设置页打开…";

  try {
    await globalThis.GCT.builtinTranslator.prepare((progress) => {
      const percent = Math.round(progress * 100);

      translationStatus.textContent =
        percent < 100
          ? `正在准备翻译资源：${percent}%`
          : "资源准备完成，正在初始化…";
    });

    translationStatus.textContent = "已就绪。";
    enableTranslationButton.hidden = true;
  } catch (error) {
    console.error("[GCT] 启用本地翻译失败：", error);

    translationStatus.textContent = "启用失败，请重试。";
    enableTranslationButton.textContent = "重新启用";
  } finally {
    enableTranslationButton.disabled = false;
  }
});

translationProvider.addEventListener(
  "change",
  updateApiSettingsVisibility
);

saveSettingsButton.addEventListener("click", async () => {
  const inputs = [apiEndpoint, apiKey, apiModel];

  for (const input of inputs) {
    input.value = input.value.trim();
  }

  if (translationProvider.value === "openai-compatible") {
    for (const input of inputs) {
      if (!input.reportValidity()) {
        return;
      }
    }
  }

  const settings = {
    provider: translationProvider.value,
    endpoint: apiEndpoint.value,
    apiKey: apiKey.value,
    model: apiModel.value,
  };

  saveSettingsButton.disabled = true;
  translationProvider.disabled = true;
  apiSettings.disabled = true;
  settingsStatus.textContent = "正在保存…";

  try {
    await globalThis.GCT.settings.save(settings);
    settingsStatus.textContent = "配置已保存。";
  } catch (error) {
    console.error("[GCT] 保存配置失败：", error);
    settingsStatus.textContent = "保存失败，请重试。";
  } finally {
    saveSettingsButton.disabled = false;
    translationProvider.disabled = false;
    updateApiSettingsVisibility();
  }
});

testApiButton.addEventListener("click", async () => {
  apiTestStatus.textContent = "";

  for (const input of [apiEndpoint, apiKey, apiModel]) {
    input.value = input.value.trim();

    if (!input.reportValidity()) {
      return;
    }
  }

  const settings = {
    provider: translationProvider.value,
    endpoint: apiEndpoint.value,
    apiKey: apiKey.value,
    model: apiModel.value,
  };

  apiSettings.disabled = true;
  translationProvider.disabled = true;
  saveSettingsButton.disabled = true;

  try {
    const endpoint = globalThis.GCT.apiTranslator.buildEndpoint(settings.endpoint);

    apiTestStatus.textContent = "正在申请接口访问权限…";

    const granted = await chrome.permissions.request({
      origins: [`https://${endpoint.hostname}/*`],
    });

    if (!granted) {
      apiTestStatus.textContent = "未获得访问权限，未发送测试请求。";
      return;
    }

    apiTestStatus.textContent = "正在测试，请保持设置页打开…";

    const translatedText = await globalThis.GCT.apiTranslator.translate(
      "fix: resolve login error",
      settings
    );

    apiTestStatus.textContent = `测试成功，译文：${translatedText}`;
  } catch (error) {
    console.error("[GCT] API 测试失败：", error);

    apiTestStatus.textContent =
      error.name === "TimeoutError"
        ? "请求超时，请重试或检查模型响应速度。"
        : `测试失败：${error.message}`;
  } finally {
    translationProvider.disabled = false;
    saveSettingsButton.disabled = false;
    updateApiSettingsVisibility();
  }
});

updateTranslationStatus();

updateApiSettingsVisibility();

restoreSettings();
