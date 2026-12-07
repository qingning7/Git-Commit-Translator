globalThis.GCT ??= {};

globalThis.GCT.cache = {
  createKey(sourceText, scope = ["builtin"]) {
    return "gct:translation:" + JSON.stringify([
      1,
      ...scope,
      "en",
      "zh",
      sourceText,
    ]);
  },

  async get(sourceText, scope) {
    const key = this.createKey(sourceText, scope);
    const result = await chrome.storage.local.get(key);

    return typeof result[key] === "string" ? result[key] : null;
  },

  async set(sourceText, translatedText, scope) {
    const key = this.createKey(sourceText, scope);

    await chrome.storage.local.set({
      [key]: translatedText,
    });
  },
};