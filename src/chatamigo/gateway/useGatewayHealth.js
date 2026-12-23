import { useCallback, useEffect, useState } from "react";

export function useGatewayHealth(gatewayClient) {
  const supported = typeof gatewayClient?.health === "function";
  const [state, setState] = useState(() => supported
    ? { status: "checking", configured: gatewayClient.gatewayConfigured !== false }
    : { status: "unknown", configured: false });

  const check = useCallback(async () => {
    if (!supported) return null;
    setState((current) => ({ ...current, status: "checking" }));
    let result;
    try {
      result = await gatewayClient.health();
    } catch (error) {
      result = { reachable: false, configured: gatewayClient.gatewayConfigured !== false, error: error?.message || "Gateway unavailable" };
    }
    setState({
      status: result.reachable ? "reachable" : "offline",
      configured: result.configured !== false,
      error: result.error || "",
    });
    return result;
  }, [gatewayClient, supported]);

  useEffect(() => {
    if (supported) void check();
  }, [check, supported]);

  return { ...state, supported, retry: check };
}
