import { requireOptionalNativeModule } from "expo";

export interface LanInterface {
  /** OS interface name, e.g. en0, bridge100 (iOS hotspot), wlan0, ap0. */
  name: string;
  address: string;
  /** Subnet-directed broadcast address, from the interface's real netmask. */
  broadcast: string;
}

interface LanBroadcastNative {
  getInterfacesAsync(): Promise<LanInterface[]>;
}

// Optional so a build made before this module existed (or web) still runs;
// callers then fall back to guessing the broadcast address.
const native = requireOptionalNativeModule<LanBroadcastNative>("LanBroadcast");

export const isAvailable = native != null;

/** Every up, broadcast-capable IPv4 interface; empty when the module is missing. */
export async function getLanInterfaces(): Promise<LanInterface[]> {
  if (!native) return [];
  try {
    return await native.getInterfacesAsync();
  } catch {
    return [];
  }
}
