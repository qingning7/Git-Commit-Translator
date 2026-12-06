console.log("[GCT] content script 已运行");

globalThis.GCT.builtinTranslator
  .getAvailability()
  .then((status) => {
    console.log("[GCT] 内置翻译状态：", status);
  })
  .catch((error) => {
    console.error("[GCT] 内置翻译检测失败：", error);
  });

function initializeTranslation() {
  const commits = globalThis.GCT.github.collectCommits();

  console.log("[GCT] 候选提交标题数量：", commits.length);
  console.table(commits);

  let insertedCount = 0;

  for (const commit of commits) {
    const titleContainer = commit.anchor.closest(
      'span[data-component="Text"]'
    );

    if (!titleContainer) {
      console.warn("[GCT] 无法定位标题：", commit.message);
      continue;
    }

    const nextElement = titleContainer.nextElementSibling;

    if (nextElement?.dataset.gctCommitUrl === commit.url) {
      continue;
    }

    const translation = document.createElement("span");

    translation.className = "gct-translation-preview";
    translation.dataset.gctCommitUrl = commit.url;
    translation.textContent = "正在读取缓存…";

    globalThis.GCT.cache
      .get(commit.message)
      .catch((cacheError) => {
        console.warn("[GCT] 缓存读取失败：", cacheError);
        return null;
      })
      .then(async (cachedText) => {
        if (!translation.isConnected) {
          return;
        }

        if (cachedText !== null) {
          translation.textContent = cachedText;
          translation.lang = "zh";

          console.log("[GCT] 已命中缓存：", commit.message);
          return;
        }

        console.log("[GCT] 缓存未命中：", commit.message);

        translation.textContent = "正在检查翻译环境";

        const status = await globalThis.GCT.builtinTranslator.getAvailability();

        if (status !== "available") {
          const needsSetup =
            status === "downloadable" || status === "downloading";

          if (!needsSetup) {
            translation.textContent = "当前环境暂不支持自动翻译";
            return;
          }

          const settingsLink = document.createElement("a");
          settingsLink.href = "#";
          settingsLink.textContent = "翻译模型尚未启用，点击此处完成启用";
          settingsLink.style.color = "var(--fgColor-accent, #0969da)";
          settingsLink.style.textDecoration = "underline";

          let isOpeningSettings = false;

          settingsLink.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();

            if (isOpeningSettings) {
              return;
            }

            isOpeningSettings = true;

            try {
              const response = await chrome.runtime.sendMessage({
                type: "GCT_OPEN_OPTIONS",
              });

              if (!response?.ok) {
                throw new Error(response?.error ?? "打开设置页失败");
              }

              settingsLink.textContent =
                "翻译模型尚未启用，点击此处完成启用";
            } catch (error) {
              console.error("[GCT] 请求打开设置页失败：", error);
              settingsLink.textContent = "打开设置失败，点击重试";
            } finally {
              isOpeningSettings = false;
            }
          });

          translation.replaceChildren(settingsLink);
          return;
        }

        translation.textContent = "翻译中…";

        const translatedText =
          await globalThis.GCT.builtinTranslator.translate(
            commit.message
          );

        if (translation.isConnected) {
          translation.textContent = translatedText;
          translation.lang = "zh";
        }

        try {
          await globalThis.GCT.cache.set(commit.message, translatedText);

          console.log("[GCT] 已缓存：", commit.message);
        } catch (cacheError) {
          console.warn("[GCT] 缓存写入失败：", cacheError);
        }
      })
      .catch((error) => {
        console.error("[GCT] 自动翻译失败：", error);

        if (translation.isConnected) {
          translation.textContent = "自动翻译失败";
          translation.title = error.message;
        }
      });

    translation.style.marginLeft = "8px";
    translation.style.fontSize = "12px";
    translation.style.color = "var(--fgColor-muted, #656d76)";
    titleContainer.insertAdjacentElement("afterend", translation);
    insertedCount++;
  }

  console.log("[GCT] 本次新增占位数量：", insertedCount);
}

let scanTimer = null;

function scheduleTranslation() {
  if (scanTimer !== null) {
    return;
  }

  scanTimer = setTimeout(() => {
    scanTimer = null;

    if (!globalThis.GCT.github.isCommitHistoryPage()) {
      return;
    }

    initializeTranslation();
  }, 150);
}

const observer = new MutationObserver(scheduleTranslation);

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["title", "href"],
});

window.addEventListener("popstate", scheduleTranslation);

scheduleTranslation();
