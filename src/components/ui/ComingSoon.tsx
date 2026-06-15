"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";

/**
 * Safety net for not-yet-implemented "create" entry points.
 *
 * Several Quick-Add / "New X" buttons across the app deep-link to a section
 * with `?new=1`. For sections whose create form is not built yet (Charter
 * Requests, Quotes), this component fires a clear "coming soon" toast on mount
 * instead of leaving a silent no-op button. It renders nothing visible.
 */
export function ComingSoon({ message }: { message: string }) {
  const { toast } = useToast();
  const router = useRouter();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    toast(message, "info");
    // clean the ?new=1 param so a refresh doesn't re-trigger
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    router.replace(url.pathname + (url.search ? url.search : ""));
  }, [message, toast, router]);

  return null;
}
