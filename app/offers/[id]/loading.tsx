export default function Loading() {
  return (
    <div role="status" className="bg-gray-50 px-4 pt-6 pb-10 sm:px-8 xl:px-[120px]">
      <span className="sr-only">Ładowanie...</span>
      <div className="mb-6 h-4 w-64 animate-pulse rounded bg-gray-200" />
      <div className="flex items-center gap-6">
        <div className="size-16 animate-pulse rounded-[18px] bg-gray-200 sm:size-[88px]" />
        <div className="flex flex-1 flex-col gap-3">
          <div className="h-10 w-2/3 animate-pulse rounded bg-gray-200" />
          <div className="h-5 w-1/3 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
