globalThis.GCT ??= {};

globalThis.GCT.cache = {
  createKey(sourceText) {
    return "gct:translation:" + JSON.stringify([
      1,
      "builtin",
      "en",
      "zh",
      sourceText,
    ]);
  },

  async get(sourceText) {
    const key = this.createKey(sourceText);
    const result = await chrome.storage.local.get(key);

    return typeof result[key] === "string" ? result[key] : null;
  },

  async set(sourceText, translatedText) {
    const key = this.createKey(sourceText);

    await chrome.storage.local.set({
      [key]: translatedText,
    });
  },
};