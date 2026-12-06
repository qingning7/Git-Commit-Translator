globalThis.GCT ??= {};

globalThis.GCT.builtinTranslator = {
  translatorPromise: null,

  async getAvailability() {
    if (!("Translator" in globalThis)) {
      return "unsupported";
    }

    return globalThis.Translator.availability({
      sourceLanguage: "en",
      targetLanguage: "zh",
    });
  },

  prepare(onProgress = () => {}) {
    if (!this.translatorPromise) {
      console.log("[GCT] 创建翻译器实例");

      this.translatorPromise = globalThis.Translator.create({
        sourceLanguage: "en",
        targetLanguage: "zh",
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            onProgress(event.loaded);
          });
        },
      }).catch((error) => {
        this.translatorPromise = null;
        throw error;
      });
    }

    return this.translatorPromise;
  },

  async translate(text, onProgress = () => {}) {
    const translator = await this.prepare(onProgress);

    return translator.translate(text);
  },
};