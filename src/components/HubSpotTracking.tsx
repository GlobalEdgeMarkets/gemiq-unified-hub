import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// HubSpot website tracking (portal 46485313). Production hosts only, never admin pages.
const PORTAL_ID = "46485313";

type HsCmd = [string, ...unknown[]];
declare global {
  interface Window {
    _hsq?: HsCmd[];
  }
}

export function isHubSpotTrackedHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === "globaledgemarkets.com" || h.endsWith(".globaledgemarkets.com");
}

export function isInternalPath(path: string): boolean {
  return path === "/admin" || path.startsWith("/admin/");
}

function hsq(): HsCmd[] {
  window._hsq = window._hsq || [];
  return window._hsq;
}

export function HubSpotTracking() {
  const location = useRouterState({ select: (s) => s.location });
  const path = location.pathname;
  const fullPath = location.pathname + location.searchStr;
  const loaded = useRef(false);
  const lastTracked = useRef<string | null>(null);

  // Load once, on first non-admin page on a production host.
  useEffect(() => {
    if (loaded.current || !isHubSpotTrackedHost(window.location.hostname) || isInternalPath(path)) return;
    if (document.getElementById("hs-script-loader")) {
      loaded.current = true;
      lastTracked.current = fullPath;
      return;
    }
    const s = document.createElement("script");
    s.type = "text/javascript";
    s.id = "hs-script-loader";
    s.async = true;
    s.defer = true;
    s.src = `//js.hs-scripts.com/${PORTAL_ID}.js`;
    document.head.appendChild(s);
    loaded.current = true;
    lastTracked.current = fullPath; // script tracks the first view itself
  }, [path, fullPath]);

  // Virtual page views on client-side navigation.
  useEffect(() => {
    if (!loaded.current || isInternalPath(path) || lastTracked.current === fullPath) return;
    lastTracked.current = fullPath;
    const q = hsq();
    q.push(["setPath", fullPath]);
    q.push(["trackPageView"]);
  }, [path, fullPath]);

  // Identify signed-in users by email only (queued before the next page view).
  useEffect(() => {
    if (!isHubSpotTrackedHost(window.location.hostname)) return;
    const identify = (email?: string | null) => {
      if (email) hsq().push(["identify", { email }]);
    };
    void supabase.auth.getSession().then(({ data }) => identify(data.session?.user.email));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") identify(session?.user.email);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return null;
}
