import Link from "next/link";
import { PlaneTakeoff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy-600">
        <PlaneTakeoff className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-charcoal-900">Off the flight plan</h1>
      <p className="mt-2 max-w-sm text-sm text-charcoal-600">
        We couldn&apos;t find that record. It may have been removed or the link is incorrect.
      </p>
      <Link href="/" className="btn-primary mt-5">
        Back to Command Center
      </Link>
    </div>
  );
}
