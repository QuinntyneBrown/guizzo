// A stand-in for the browser's built-in model. Tests steer it through window.fake.
export function installModel(page, settings = {}) {
  return page.addInitScript((initial) => {
    const fake = (window.fake = { availability: "available", creates: [], prompts: [], mode: "answer", ...initial });
    Object.defineProperty(window, "LanguageModel", {
      configurable: true,
      value: {
        availability: async () => {
          if (fake.availability === "throws") throw new Error("no");
          return fake.availability;
        },
        create: async ({ monitor, signal }) => {
          fake.creates.push({ activated: navigator.userActivation.isActive });
          const events = new EventTarget();
          monitor?.(events);
          fake.progress = (loaded) => events.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded }));
          if (fake.availability !== "available")
            await new Promise((resolve, reject) => {
              fake.finish = resolve;
              fake.fail = () => reject(new Error("failed"));
              signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError")));
            });
          return {
            prompt: async (text, options) => {
              fake.prompts.push(text);
              if (fake.mode === "quota") throw new DOMException("", "QuotaExceededError");
              if (fake.mode === "abort") throw new DOMException("", "AbortError");
              if (fake.mode === "hang")
                await new Promise((_, reject) =>
                  options.signal.addEventListener("abort", () => reject(new DOMException("", "AbortError"))),
                );
              return typeof fake.answer === "string" ? fake.answer : JSON.stringify(fake.answer);
            },
            destroy() {},
          };
        },
      },
    });
  }, settings);
}
