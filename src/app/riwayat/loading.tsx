import { Skeleton } from "@/components/ui/skeleton";

export default function RiwayatLoading() {
  return (
    <div className="mx-auto max-w-[1280px] p-6 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-36 w-full rounded-[20px]" />
      <Skeleton className="h-80 w-full rounded-[20px]" />
    </div>
  );
}
