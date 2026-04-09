import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function AdminLoading() {
  return (
    <div className="flex justify-center py-20">
      <LoadingSpinner className="h-8 w-8" />
    </div>
  );
}
