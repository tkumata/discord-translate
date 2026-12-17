import { createReceivedTranslationCache } from "./received-translation-cache.js";
import {
  isPlainObject,
  TranslationError,
  toErrorCode,
  validateMessage,
  validateSender,
} from "./translation-protocol.js";
import { TranslationQueue, sha256Hex } from "./translation-queue.js";
import { BridgeRegistry } from "./bridge-registry.js";
import { readProvider, validateProvider } from "./translation-provider.js";
import { createNativeHelper } from "./chatgpt-native.js";

export const REQUEST_PORT_NAME = "discord-translate-request";

export function connectRequestPort(port, runtimeId, translator, receivedCache, getProvider = async () => "local") {
  if (port?.name !== REQUEST_PORT_NAME || !validateSender(port.sender, runtimeId)) {
    port?.disconnect?.();
    return false;
  }
  let received = false;
  let closed = false;
  const controller = new AbortController();
  const send = (message) => {
    if (closed) return;
    try {
      port.postMessage(message);
    } catch {
      closed = true;
      controller.abort();
    }
  };
  const finish = (message) => {
    send(message);
    closed = true;
    controller.abort();
  };
  port.onDisconnect.addListener(() => {
    closed = true;
    controller.abort();
  });
  port.onMessage.addListener((message) => {
    if (closed) return;
    if (received) {
      finish({ type: "error", error: "invalid_input" });
      return;
    }
    received = true;
    let validated;
    try {
      validated = validateMessage(message, port.sender.url);
    } catch (value) {
      finish({ type: "error", error: toErrorCode(value) });
      return;
    }
    void getProvider().then(async (provider) => {
      if (closed) return;
      const text = await translator.translate(validated.text, port.sender.tab.id, {
        provider,
        targetLanguage: validated.targetLanguage,
        signal: controller.signal,
        onProgress: (text) => send({ type: "progress", text }),
      });
      if (closed) return;
      if (validated.targetLanguage === "en") {
        finish({ type: "result", text });
        return;
      }
      const cache = await receivedCache.save({ ...validated, provider }, text, { signal: controller.signal });
      finish({ type: "result", text, cache, provider });
    }).catch((value) => finish({ type: "error", error: toErrorCode(value) }));
  });
  return true;
}

export const defaultBridgeRegistry = new BridgeRegistry();
export const defaultTranslator = new TranslationQueue({
  requestImpl: (tabId, payload, options) => defaultBridgeRegistry.request(tabId, payload, options),
});

export function registerChromeListeners(
  chromeApi = globalThis.chrome,
  translator = defaultTranslator,
  bridgeRegistry = defaultBridgeRegistry,
  receivedCache = createReceivedTranslationCache(chromeApi?.storage?.local, { hashImpl: sha256Hex }),
) {
  if (!chromeApi?.runtime?.onConnect?.addListener) return false;
  const ensureStarted = createNativeHelper(chromeApi.runtime);
  let providerRevision = 0;
  const ensureSelected = async (expected) => {
    const revision = providerRevision;
    try {
      const provider = await readProvider(chromeApi.storage.local);
      if (revision !== providerRevision || (expected !== undefined && expected !== provider)) return { ok: false };
      return await ensureStarted(provider);
    } catch { return { ok: false }; }
  };
  const startHelper = () => {
    void ensureSelected().then((state) => {
      if (!state.ok) console.warn("translation_server_unavailable");
    });
  };
  chromeApi.runtime.onStartup?.addListener(startHelper);
  chromeApi.storage.onChanged?.addListener((changes, area) => {
    if (area !== "local" || !changes.provider) return;
    providerRevision++;
    startHelper();
  });
  startHelper();

  chromeApi.runtime.onConnect.addListener((port) => {
    if (port.name === REQUEST_PORT_NAME) {
      connectRequestPort(port, chromeApi.runtime.id, translator, receivedCache,
        async () => {
          const provider = await readProvider(chromeApi.storage.local);
          if (!(await ensureSelected(provider)).ok) throw new TranslationError("network_error");
          return provider;
        });
      return;
    }
    bridgeRegistry.connect(
      port,
      chromeApi.runtime.id,
      chromeApi.runtime.getURL("bridge.html"),
    );
  });

  chromeApi.runtime.onMessage.addListener((message, sender, respond) => {
    if (message?.type === "startTranslationServer") {
      if (sender.id !== chromeApi.runtime.id || sender.url !== chromeApi.runtime.getURL("popup.html") || sender.tab) {
        respond({ ok: false });
        return false;
      }
      if (message.provider !== "local" && message.provider !== "chatgpt") {
        respond({ ok: false });
        return false;
      }
      void ensureSelected(message.provider).then(respond);
      return true;
    }
    const deleting = message?.type === "deleteTranslation";
    if (!deleting && message?.type !== "lookupTranslation") return false;
    const failure = (error) => deleting ? { removed: false, error } : { status: "miss", error };
    if (!validateSender(sender, chromeApi.runtime.id)) {
      respond(failure("invalid_sender"));
      return false;
    }
    let validated;
    try {
      if (!isPlainObject(message)) throw new TranslationError("invalid_input");
      if (deleting) {
        const { provider, ...request } = message;
        const target = validateMessage({ ...request, type: "translate" }, sender.url);
        validateProvider(provider);
        void receivedCache.remove({ ...target, provider })
          .then(respond, () => respond(failure("cache_delete_failed")));
        return true;
      }
      validated = validateMessage({ ...message, type: "translate" }, sender.url);
    }
    catch {
      respond(failure("invalid_input"));
      return false;
    }
    void readProvider(chromeApi.storage.local)
      .then(async (provider) => {
        const result = await receivedCache.lookup({ ...validated, provider });
        return result.status === "hit" ? { ...result, provider } : result;
      })
      .then(respond, () => respond({ status: "miss", error: "cache_read_failed" }));
    return true;
  });
  void receivedCache.cleanup();

  if (chromeApi.runtime.onInstalled?.addListener) {
    chromeApi.runtime.onInstalled.addListener((details) => {
      if (details?.reason === "install") {
        void chromeApi.storage?.local?.set?.({ enabled: false, provider: "local" });
      }
    });
  }
  return true;
}

if (typeof chrome !== "undefined") registerChromeListeners();
