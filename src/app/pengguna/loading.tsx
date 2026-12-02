import { Skeleton } from "@/components/ui/skeleton";

export default function PenggunaLoading() {
  return (
    <div className="mx-auto max-w-[1280px] p-6 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-72 w-full rounded-[20px]" />
    </div>
  );
}
