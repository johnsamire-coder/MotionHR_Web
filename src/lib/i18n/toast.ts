import { toast as base } from "sonner";
import { tr } from "./translate";

// نفس toast بتاع sonner لكن بيترجم الرسالة والوصف لو اللغة إنجليزي
type Opts = { description?: unknown } & Record<string, unknown>;
const tOpts = <O>(o: O): O => {
  if (o && typeof o === "object" && typeof (o as Opts).description === "string") {
    return { ...(o as Opts), description: tr((o as Opts).description as string) } as O;
  }
  return o;
};
const wrap = <F extends (...a: any[]) => any>(fn: F): F =>
  ((msg: unknown, opts?: unknown, ...rest: unknown[]) => fn(tr(msg as string), tOpts(opts), ...rest)) as unknown as F;

const toast = Object.assign(wrap(base), {
  ...base,
  success: wrap(base.success),
  error: wrap(base.error),
  info: wrap(base.info),
  warning: wrap(base.warning),
  message: wrap(base.message),
  loading: wrap(base.loading),
}) as typeof base;

export { toast };
