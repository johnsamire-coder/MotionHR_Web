import * as R from "react/jsx-dev-runtime";
import { trProps } from "./translate";

export const Fragment = R.Fragment;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export function jsxDEV(type: Any, props: Any, key: Any, isStatic: Any, source: Any, self: Any) {
  return R.jsxDEV(type, trProps(props), key, isStatic, source, self);
}
export type { JSX } from "react/jsx-dev-runtime";
