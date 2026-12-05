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

  async translate(text, onProgress = () => {}) {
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

    const translator = await this.translatorPromise;
    return translator.translate(text);
  },
};