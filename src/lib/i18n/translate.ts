/**
 * ترجمة الواجهة للإنجليزي وقت العرض.
 * كل نص عربي بيعدّي على jsx-runtime (أو على tr()) بيتدوّر عليه في قاموس en.json
 * لو اللغة إنجليزي. لو مش لاقيه بيفضل عربي زي ما هو.
 */
type Lang = "ar" | "en";

const AR = /[؀-ۿ]/;
let current: Lang = "ar";
let exact: Record<string, string> | null = null;
let patterns: { re: RegExp; en: string }[] = [];
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function readSavedLang(): Lang {
  if (typeof window === "undefined") return "ar";
  try {
    const raw = window.localStorage.getItem("motionhr_language");
    const lang = raw ? JSON.parse(raw)?.state?.lang : null;
    return lang === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

function notify() {
  listeners.forEach((fn) => fn());
}

function ensureDict() {
  if (exact || loading || typeof window === "undefined") return;
  loading = import("./en.json").then((m) => {
    const data = (m.default ?? m) as unknown as { exact: Record<string, string>; patterns: [string, string][] };
    exact = data.exact;
    patterns = data.patterns.map(([src, en]) => ({ re: new RegExp("^" + src + "$"), en }));
    notify();
  });
}

export function setI18nLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  if (lang === "en") ensureDict();
  notify();
}

export function getI18nLang(): Lang {
  return current;
}

/** بيرجع رقم بيتغير كل ما اللغة أو القاموس يتغيروا — بيستخدمه الـ Provider كـ key */
export function subscribeI18n(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function i18nReady() {
  return current === "ar" || exact !== null;
}

function lookup(s: string): string {
  if (!exact) return s;
  const key = s.replace(/\s+/g, " ").trim();
  if (!key) return s;
  let out = exact[key];
  if (out === undefined) {
    for (const p of patterns) {
      const m = p.re.exec(key);
      if (m) {
        out = p.en.replace(/\$(\d+)/g, (_, i) => tr(m[Number(i)] ?? ""));
        break;
      }
    }
  }
  if (out === undefined) return s;
  const lead = s.match(/^\s*/)?.[0] ?? "";
  const trail = s.match(/\s*$/)?.[0] ?? "";
  return lead + out + trail;
}

/** ترجمة نص واحد (للـ toast و confirm وغيرهم من اللي مش JSX) */
export function tr(s: string): string;
export function tr<T>(s: T): T;
export function tr(s: unknown): unknown {
  if (current !== "en" || typeof s !== "string" || !AR.test(s)) return s;
  return lookup(s);
}

function trChildren(c: unknown): unknown {
  if (typeof c === "string") return tr(c);
  if (Array.isArray(c)) {
    let changed = false;
    const out = c.map((x) => {
      const y = trChildren(x);
      if (y !== x) changed = true;
      return y;
    });
    return changed ? out : c;
  }
  return c;
}

const TEXT_PROPS = ["placeholder", "title", "aria-label", "alt", "label", "description", "tooltip", "emptyText", "emptyMessage", "subtitle", "text", "message", "confirmText", "cancelText"];

export function trProps<P>(props: P): P {
  if (current !== "en" || !exact || !props || typeof props !== "object") return props;
  const p = props as Record<string, unknown>;
  let out: Record<string, unknown> | null = null;
  if ("children" in p) {
    const c = trChildren(p.children);
    if (c !== p.children) (out ??= { ...p }).children = c;
  }
  for (const k of TEXT_PROPS) {
    const v = p[k];
    if (typeof v === "string" && AR.test(v)) {
      const t = tr(v);
      if (t !== v) (out ??= { ...p })[k] = t;
    }
  }
  return (out ?? props) as P;
}

// أول ما الملف يتحمّل في المتصفح ناخد اللغة المحفوظة
if (typeof window !== "undefined") {
  current = readSavedLang();
  if (current === "en") ensureDict();
  // رسائل التأكيد والتنبيه بتاعة المتصفح
  const w = window as unknown as Record<string, unknown> & { __i18nPatched?: boolean };
  if (!w.__i18nPatched) {
    w.__i18nPatched = true;
    const oc = window.confirm.bind(window);
    const oa = window.alert.bind(window);
    const op = window.prompt.bind(window);
    window.confirm = (m?: string) => oc(tr(m));
    window.alert = (m?: unknown) => oa(tr(m as string));
    window.prompt = (m?: string, d?: string) => op(tr(m), d);
  }
}
