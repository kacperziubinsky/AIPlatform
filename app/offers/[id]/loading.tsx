export default function Loading() {
  return (
    <div role="status" className="container mx-auto px-4 py-8 max-w-4xl">
      <span className="sr-only">Ładowanie...</span>
      <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-6" />
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="h-8 w-2/3 bg-gray-200 animate-pulse rounded" />
        <div className="h-5 w-1/3 bg-gray-200 animate-pulse rounded" />
        <div className="h-24 bg-gray-100 animate-pulse rounded mt-6" />
      </div>
    </div>
  );
}
