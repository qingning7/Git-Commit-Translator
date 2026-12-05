globalThis.GCT ??= {};

globalThis.GCT.github = {
  isCommitHistoryPage() {
    return /^\/[^/]+\/[^/]+\/commits(?:\/|$)/.test(
      window.location.pathname
    );
  },

  getCommitLinks() {
    return document.querySelectorAll(
      'a[title][href*="/commit/"]'
    );
  },

  collectCommits() {
    const links = this.getCommitLinks();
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

    return Array.from(commitsByUrl.values());
  },
};