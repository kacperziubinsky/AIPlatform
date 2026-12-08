export default function Loading() {
  return (
    <div role="status" aria-label="Ładowanie..." className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-6" />
      <div className="h-64 bg-gray-100 animate-pulse rounded-xl border border-gray-200" />
    </div>
  );
}
