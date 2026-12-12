/**
 * The strings the page looks keys up in, per build.
 *
 * The customer build — a client's page, served to anyone with a link — carries
 * only the parts the clients' side reads: `shared` (the chrome) and `customer`
 * (its own). Every other build carries every part. `SURFACE_SIDE` folds to a
 * literal, so the other branch, and the `staff` part only it names, is not in
 * the customer's file at all.
 */
import { SURFACE_SIDE } from "../../surface.ts";
import { CUSTOMER, SHARED, STAFF, bundleOf } from "./index.ts";

export const RUNTIME_MESSAGES =
  SURFACE_SIDE === "customer" ? /*#__PURE__*/ bundleOf([SHARED, CUSTOMER]) : /*#__PURE__*/ bundleOf([SHARED, CUSTOMER, STAFF]);
