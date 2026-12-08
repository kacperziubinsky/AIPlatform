export default function Loading() {
  return (
    <div role="status" aria-label="Ładowanie..." className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-2xl h-96 bg-gray-100 animate-pulse rounded-2xl border border-gray-200" />
    </div>
  );
}
