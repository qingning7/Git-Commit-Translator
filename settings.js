globalThis.GCT ??= {};

globalThis.GCT.settings = {
  storageKey: "gct:settings",

  defaults: {
    provider: "builtin",
    endpoint: "",
    apiKey: "",
    model: "",
  },

  async get() {
    const result = await chrome.storage.local.get(this.storageKey);

    return {
      ...this.defaults,
      ...result[this.storageKey],
    };
  },

  async save(settings) {
    const config = {
      provider: settings.provider,
      endpoint: settings.endpoint.trim(),
      apiKey: settings.apiKey.trim(),
      model: settings.model.trim(),
    };

    await chrome.storage.local.set({
      [this.storageKey]: config,
    });
  },
};