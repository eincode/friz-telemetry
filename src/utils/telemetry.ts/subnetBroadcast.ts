import * as Network from "expo-network";
import { Platform } from "react-native";
import { getLanInterfaces, isAvailable as lanModuleAvailable } from "../../../modules/lan-broadcast";

export const LIMITED_BROADCAST = "255.255.255.255";

/** iOS Personal Hotspot always hands out 172.20.10.0/28. */
const IOS_HOTSPOT_BROADCAST = "172.20.10.15";

/**
 * Every address the discovery heartbeat should go to, so the console is found
 * whichever network it shares with the phone: home Wi-Fi, or the phone's own
 * hotspot (where the phone has no Wi-Fi client address at all, and on iOS the
 * subnet is a /28, not a /24).
 *
 * Subnet-directed broadcasts (e.g. 192.168.1.255) come first: iOS routes them
 * far more reliably than the limited broadcast 255.255.255.255, which also
 * leaves through the default route — cellular — while the phone is a hotspot.
 */
export async function getBroadcastTargets(): Promise<string[]> {
  const targets = new Set<string>();

  for (const iface of await getLanInterfaces()) targets.add(iface.broadcast);

  if (!lanModuleAvailable) {
    // Build without the native module: guess from the Wi-Fi address,
    // assuming a /24 home network.
    const ip = await Network.getIpAddressAsync().catch(() => null);
    const parts = ip?.split(".");
    if (parts?.length === 4 && ip !== "0.0.0.0") {
      targets.add(`${parts[0]}.${parts[1]}.${parts[2]}.255`);
    }
    if (Platform.OS === "ios") targets.add(IOS_HOTSPOT_BROADCAST);
  }

  targets.add(LIMITED_BROADCAST);
  return [...targets];
}
