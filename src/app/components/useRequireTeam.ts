"use client";

import { useEffect, useState } from "react";

export function useRequireTeam(eventId?: string) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const qs = eventId ? `?eventId=${eventId}` : "";
        const res = await fetch(`/api/teams/me${qs}`, { cache: "no-store" });

        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }

        const data = await res.json().catch(() => ({}));

        if (data?.isAdmin) {
          setLoading(false);
          return;
        }

        if (!data?.hasTeam) {
          window.location.href = "/event";
          return;
        }
      } catch {
        window.location.href = "/login";
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { loading };
}
