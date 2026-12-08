import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-lime-700 text-white flex justify-between items-stretch">
      <div className="flex items-center p-4">
        <p className="text-sm">&copy; AI Jobs Portal. Wszelkie prawa zastrzeżone.</p>
      </div>
      <nav aria-label="Stopka" className="flex items-center">
        <ul className="flex space-x-4 p-4">
          <li>
            <Link href="/privacy" className="hover:underline">
              Polityka prywatności
            </Link>
          </li>
          <li>
            <Link href="/terms" className="hover:underline">
              Regulamin
            </Link>
          </li>
          <li>
            <Link href="/contact" className="hover:underline">
              Kontakt
            </Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
