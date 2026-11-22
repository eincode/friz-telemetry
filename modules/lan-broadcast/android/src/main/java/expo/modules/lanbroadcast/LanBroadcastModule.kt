package expo.modules.lanbroadcast

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.Inet4Address
import java.net.NetworkInterface

class LanBroadcastModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LanBroadcast")

    // One entry per up, broadcast-capable IPv4 interface. Unlike
    // expo-network's IP lookup (WifiInfo, which reads 0.0.0.0 while the phone
    // hosts a hotspot) this includes the tethering interface (ap0, swlan0,
    // wlan1, ...), with the broadcast address from its real prefix length.
    AsyncFunction("getInterfacesAsync") {
      val result = mutableListOf<Map<String, String>>()
      val interfaces = try {
        NetworkInterface.getNetworkInterfaces()?.toList().orEmpty()
      } catch (e: Exception) {
        emptyList()
      }
      for (iface in interfaces) {
        val usable = try {
          iface.isUp && !iface.isLoopback && !iface.isPointToPoint
        } catch (e: Exception) {
          false
        }
        if (!usable) continue
        for (ia in iface.interfaceAddresses) {
          val address = ia.address as? Inet4Address ?: continue
          val broadcast = ia.broadcast ?: continue
          if (address.isLinkLocalAddress) continue
          result.add(
            mapOf(
              "name" to iface.name,
              "address" to (address.hostAddress ?: continue),
              "broadcast" to (broadcast.hostAddress ?: continue),
            )
          )
        }
      }
      result
    }
  }
}
