import ExpoModulesCore
import Darwin

/// Interfaces that never reach a console on the local network: cellular data,
/// VPN tunnels, Apple-to-Apple links.
private let skippedPrefixes = ["pdp_ip", "utun", "ipsec", "awdl", "llw", "lo"]

public class LanBroadcastModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LanBroadcast")

    /// One entry per up, broadcast-capable IPv4 interface. Unlike
    /// expo-network's IP lookup this includes the Personal Hotspot bridge
    /// (`bridge100`, 172.20.10.0/28), and the broadcast address comes from
    /// the real netmask rather than an assumed /24.
    AsyncFunction("getInterfacesAsync") { () -> [[String: String]] in
      var result: [[String: String]] = []
      var ifaddr: UnsafeMutablePointer<ifaddrs>?
      guard getifaddrs(&ifaddr) == 0, let first = ifaddr else { return result }
      defer { freeifaddrs(ifaddr) }

      for ptr in sequence(first: first, next: { $0.pointee.ifa_next }) {
        let ifa = ptr.pointee
        guard let addr = ifa.ifa_addr, let mask = ifa.ifa_netmask,
              addr.pointee.sa_family == UInt8(AF_INET) else { continue }
        let flags = Int32(bitPattern: ifa.ifa_flags)
        guard flags & IFF_UP != 0, flags & IFF_LOOPBACK == 0, flags & IFF_BROADCAST != 0 else { continue }
        let name = String(cString: ifa.ifa_name)
        if skippedPrefixes.contains(where: { name.hasPrefix($0) }) { continue }

        let ip = addr.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { $0.pointee.sin_addr.s_addr }
        let netmask = mask.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { $0.pointee.sin_addr.s_addr }
        // A link-local (169.254/16) address means the interface has no real
        // network behind it yet.
        if UInt32(bigEndian: ip) >> 16 == 0xA9FE { continue }
        let broadcast = ip | ~netmask

        result.append([
          "name": name,
          "address": format(ip),
          "broadcast": format(broadcast),
        ])
      }
      return result
    }
  }

  private func format(_ raw: in_addr_t) -> String {
    var addr = in_addr(s_addr: raw)
    var buf = [CChar](repeating: 0, count: Int(INET_ADDRSTRLEN))
    inet_ntop(AF_INET, &addr, &buf, socklen_t(INET_ADDRSTRLEN))
    return String(cString: buf)
  }
}
