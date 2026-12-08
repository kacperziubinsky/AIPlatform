import SearchBar from "@/components/ui/search-bar";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center p-24">
      <h1 className="text-4xl font-bold">AI Jobs Portal</h1>
      <p className="text-lg">Znajdź swoją następną pracę w AI dzięki wyselekcjonowanym ofertom.</p>
      <SearchBar />
    </div>
  );
}
