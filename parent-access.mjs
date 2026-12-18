import { BlockList, isIPv4 } from "node:net";
const privateNetworks = new BlockList();
for (const [network, bits] of [
  ["10.0.0.0", 8],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
])
  privateNetworks.addSubnet(network, bits);
export function parentNetwork(peer, local, range = process.env.THINKLE_LAN) {
  if (peer === "127.0.0.1" || peer === "::1") return true;
  if (!isIPv4(peer) || !privateNetworks.check(peer)) return false;
  if (peer === local) return true;
  if (!range) return false;
  const [network, bits] = range.split("/");
  if (
    !isIPv4(network) ||
    !privateNetworks.check(network) ||
    !/^([1-2][0-9]|3[0-2]|[89])$/.test(bits)
  )
    return false;
  const allowed = new BlockList();
  allowed.addSubnet(network, Number(bits));
  return allowed.check(peer);
}
