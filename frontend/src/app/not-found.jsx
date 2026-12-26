import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="auth">
      <section className="panel space-y-4 text-center">
        <div className="flex justify-center">
          <Brand />
        </div>
        <h1 className="!mt-2">Page not found</h1>
        <p className="m-0">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button asChild>
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
