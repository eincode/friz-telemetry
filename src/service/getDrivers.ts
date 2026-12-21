import ky from "ky";

import type { Driver } from "@/components/ui/driver-card";
import { getSession } from "@/service/getSession";
import { httpUrl } from "@/utils/serverUrl";

export interface ApiDriver {
  id: number;
  name: string;
  country: string;
  psnId: string;
  carCode: number;
  connected: boolean;
  lastSeen: number;
  /** Not sent by `/drivers` today; read from the session roster instead. */
  photoVersion?: number;
}

export interface GetDriversResponse {
  drivers: ApiDriver[];
}

/** `GET /driver/:id/photo?v=<photoVersion>`: versioned, so it caches for good. */
export function driverPhotoUrl(
  serverUrl: string,
  driverId: number,
  photoVersion: number,
) {
  return `${httpUrl(serverUrl)}/driver/${driverId}/photo?v=${photoVersion}`;
}

/**
 * Photo versions by driver id. Only the session roster carries
 * `photoVersion`; a missing session or an older relay just means no photos.
 */
function getPhotoVersions(serverUrl: string): Promise<Map<number, number>> {
  return getSession(serverUrl)
    .then(
      ({ session }) =>
        new Map(
          session.roster.flatMap((r) =>
            r.photoVersion != null ? [[r.id, r.photoVersion] as const] : [],
          ),
        ),
    )
    .catch(() => new Map());
}

export function getDrivers(serverUrl: string) {
  return Promise.all([
    ky.get(`${httpUrl(serverUrl)}/drivers`).json<GetDriversResponse>(),
    getPhotoVersions(serverUrl),
  ]).then(([{ drivers }, photoVersions]) =>
    drivers.map((d): Driver => {
      const photoVersion = d.photoVersion ?? photoVersions.get(d.id);
      return {
        id: String(d.id),
        fullName: d.name,
        psnId: d.psnId ?? "",
        hasJoinedSession: d.connected,
        photoUrl:
          photoVersion != null
            ? driverPhotoUrl(serverUrl, d.id, photoVersion)
            : undefined,
      };
    }),
  );
}
