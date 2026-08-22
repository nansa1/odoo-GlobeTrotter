import { api } from "./client";
import type { PublicTrip, Trip } from "../types";

/** Read-only fetch of a shared trip by its public share token. No auth
 *  header is required (the axios interceptor still attaches one if the
 *  viewer happens to be logged in, but the backend ignores it here). */
export const getPublicTrip = (token: string) =>
  api.get<PublicTrip>(`/api/public/trips/${token}`).then((r) => r.data);

/** Clones a shared trip into the *currently logged-in* viewer's account.
 *  Requires auth -- the caller should send the viewer to /login first if
 *  there's no user, then back to this share link to finish the copy. */
export const copyPublicTrip = (token: string) =>
  api.post<Trip>(`/api/public/trips/${token}/copy`).then((r) => r.data);