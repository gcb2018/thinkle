// Use the actual TCP peer. Forwarded headers cannot grant dashboard access.
export function parentNetwork(peer, local) {
  return (
    peer === local ||
    peer === "127.0.0.1" ||
    (local === "10.0.1.148" && /^10\.0\.1\.\d{1,3}$/.test(peer))
  );
}
