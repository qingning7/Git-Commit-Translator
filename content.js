console.log("[GCT] content script 已运行");

const isCommitHistory =
  /^\/[^/]+\/[^/]+\/commits(?:\/|$)/.test(window.location.pathname);

function initializePreview() {
  const links = document.querySelectorAll(
    'a[title][href*="/commit/"]'
  );

  const commitsByUrl = new Map();

  for (const link of links) {
    const rawTitle = link.getAttribute("title") ?? ""; 
    const message = rawTitle.split(/\r?\n/)[0].trim();
    const url = link.href;

    if (!message || commitsByUrl.has(url)) {
      continue;
    }

    commitsByUrl.set(url, {
      message,
      url,
      anchor: link,
    });
  }

  const commits = Array.from(commitsByUrl.values());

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

    const preview = document.createElement("span");

    preview.className = "gct-translation-preview";
    preview.dataset.gctCommitUrl = commit.url;
    preview.textContent = "【译文占位】这里将显示中文翻译";

    preview.style.marginLeft = "8px";
    preview.style.fontSize = "12px";
    preview.style.color = "var(--fgColor-muted, #656d76)";
    titleContainer.insertAdjacentElement("afterend", preview);
    insertedCount++;
  }

  console.log("[GCT] 本次新增占位数量：", insertedCount);
}

if (isCommitHistory) {
  const observer = new MutationObserver(tryInitialize);

  function tryInitialize() {
    const firstLink = document.querySelector(
      'a[title][href*="/commit/"]'
    );

    if (!firstLink) {
      return;
    }

    observer.disconnect();
    initializePreview();
  }

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["title", "href"],
  });

  tryInitialize();
} else {
  console.log("[GCT] 当前页面不是提交历史页面");
}