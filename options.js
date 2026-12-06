const translationStatus = document.getElementById("translation-status");
const enableTranslationButton = document.getElementById("enable-translation");

async function updateTranslationStatus() {
  try {
    const status =
      await globalThis.GCT.builtinTranslator.getAvailability();

    console.log("[GCT] 设置页翻译状态：", status);

    const needSetup = status === "downloadable" || status === "downloading";
    enableTranslationButton.hidden = !needSetup;

    const statusMessages = {
      available: "已就绪，可以进行英文到中文的翻译。",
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

updateTranslationStatus();