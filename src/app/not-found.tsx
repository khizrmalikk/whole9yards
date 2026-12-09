import Link from "next/link";
import { LogoMark } from "@/components/site/Logo";

export default function NotFound() {
  return (
    <main className="gutter flex min-h-screen flex-col justify-between py-8">
      <Link href="/" aria-label="The Whole 9 Yards, home">
        <LogoMark className="h-7 w-auto" />
      </Link>
      <div>
        <h1 className="display-xl max-w-[12ch]">This room doesn&apos;t exist.</h1>
        <p className="lead mt-8 max-w-[36ch] text-smoke">
          The page may have moved, or the project is no longer in the portfolio.
        </p>
        <div className="mt-10 flex gap-6">
          <Link href="/work" className="link-line">
            See the work
          </Link>
          <Link href="/" className="link-line">
            Back to home
          </Link>
        </div>
      </div>
      <p className="note text-smoke">404</p>
    </main>
  );
}
