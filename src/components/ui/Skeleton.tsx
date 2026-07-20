export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton rounded ${className}`} />;
}

/** Skeleton for ticket card grids (/support). */
export function TicketGridSkeleton() {
  return (
    <div className="animate-fade-in">
      <Skeleton className="h-10 w-72 mb-3" />
      <Skeleton className="h-4 w-56 mb-8" />
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-[#2a2a2c] border-4 border-black pixel-border p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-3/4" />
              </div>
              <Skeleton className="h-5 w-16" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for the chat-style ticket view (user + staff). */
export function TicketViewSkeleton() {
  return (
    <div className="animate-fade-in">
      {/* Meta header */}
      <div className="bg-[#2a2a2c] border-4 border-black pixel-border p-6 mb-6 space-y-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex justify-between pt-4 border-t-2 border-white/10">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-36" />
        </div>
      </div>
      {/* Thread */}
      <div className="bg-[#1f1f21] border-4 border-black pixel-border p-6 mb-6 space-y-6">
        {[false, true, false, true, false].map((left, i) => (
          <div
            key={i}
            className={`flex gap-3 ${left ? "" : "flex-row-reverse"}`}
          >
            <Skeleton className="w-9 h-9 rounded-full shrink-0" />
            <div className="space-y-2 w-2/3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className={`h-14 rounded-2xl ${left ? "rounded-bl-sm" : "rounded-br-sm"}`} />
            </div>
          </div>
        ))}
      </div>
      {/* Reply box */}
      <div className="flex gap-3">
        <Skeleton className="h-14 flex-1" />
        <Skeleton className="h-14 w-24" />
      </div>
    </div>
  );
}

/** Skeleton for the notifications list. */
export function NotificationsSkeleton() {
  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-[#2a2a2c] border-4 border-black pixel-border p-5 flex items-start gap-4"
          >
            <Skeleton className="w-10 h-10 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Skeleton for the create-ticket form. */
export function FormSkeleton() {
  return (
    <div className="max-w-2xl mx-auto bg-[#2a2a2c] border-4 border-black pixel-border p-8 space-y-6 animate-fade-in">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-12 w-full" />
        </div>
      ))}
      <Skeleton className="h-14 w-full" />
    </div>
  );
}

/** Skeleton for the staff dashboard table. */
export function DashboardSkeleton() {
  return (
    <div className="flex gap-6 animate-fade-in">
      <div className="hidden lg:block w-64 shrink-0 bg-[#2a2a2c] border-4 border-black pixel-border p-5 space-y-3 self-start">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
      <div className="flex-1 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-10 w-full max-w-md" />
        <div className="bg-[#2a2a2c] border-4 border-black pixel-border p-4 space-y-3">
          <Skeleton className="h-8 w-full" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
