"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";

export function NoteComposer({
  clientId,
  tripId,
  quoteId,
  aircraftId,
  placeholder = "Add a note…",
}: {
  clientId?: string;
  tripId?: string;
  quoteId?: string;
  aircraftId?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!body.trim()) return;
    setBusy(true);
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, clientId, tripId, quoteId, aircraftId }),
    });
    setBusy(false);
    if (res.ok) {
      setBody("");
      toast("Note added");
      router.refresh();
    } else {
      toast("Failed to add note", "error");
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={2}
        className="input flex-1 resize-none"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
        }}
      />
      <button disabled={busy} onClick={submit} className="btn-gold sm:self-end">
        Add Note
      </button>
    </div>
  );
}
