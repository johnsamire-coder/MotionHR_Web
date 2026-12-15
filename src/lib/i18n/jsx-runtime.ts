import * as R from "react/jsx-runtime";
import { trProps } from "./translate";

export const Fragment = R.Fragment;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export function jsx(type: Any, props: Any, key?: Any) {
  return R.jsx(type, trProps(props), key);
}
export function jsxs(type: Any, props: Any, key?: Any) {
  return R.jsxs(type, trProps(props), key);
}
export type { JSX } from "react/jsx-runtime";
