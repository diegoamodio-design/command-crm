"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Eye, CheckCircle2, XCircle, Route } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export function QuoteActions({ quoteId, status }: { quoteId: string; status: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function setStatus(next: string, msg: string) {
    setBusy(true);
    await fetch(`/api/quotes/${quoteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setBusy(false);
    toast(msg);
    router.refresh();
  }

  async function convert() {
    setBusy(true);
    const res = await fetch(`/api/quotes/${quoteId}/convert`, { method: "POST" });
    setBusy(false);
    const json = await res.json();
    if (json.redirect) {
      toast("Quote converted to trip — checklist generated");
      router.push(json.redirect);
    } else toast("Conversion failed", "error");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button disabled={busy || status !== "Draft"} onClick={() => setStatus("Sent", "Quote marked sent")} className="btn-ghost"><Send className="h-4 w-4 text-navy-500" />Mark Sent</button>
      <button disabled={busy} onClick={() => setStatus("Viewed", "Marked viewed")} className="btn-ghost"><Eye className="h-4 w-4 text-navy-500" />Mark Viewed</button>
      <button disabled={busy} onClick={() => setStatus("Approved", "Quote approved")} className="btn-ghost"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Approve</button>
      <button disabled={busy} onClick={() => setStatus("Declined", "Quote declined")} className="btn-ghost"><XCircle className="h-4 w-4 text-rose-500" />Decline</button>
      <button disabled={busy} onClick={convert} className="btn-gold"><Route className="h-4 w-4" />Convert to Trip</button>
    </div>
  );
}
