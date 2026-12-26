import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Brand } from "@/components/ui/Brand";
import { Button, Btn } from "@/components/ui/Button";

export default function UnauthorizedPage() {
  return (
    <main className="auth">
      <section className="panel space-y-4 text-center">
        <div className="flex justify-center">
          <Brand />
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="!mt-1">Access restricted</h1>
        <p className="m-0">
          Your account role does not have permission to view this page.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button asChild>
            <Link href="/app">Go to my workspace</Link>
          </Button>
          <Btn asChild>
            <Link href="/login">Switch account</Link>
          </Btn>
        </div>
      </section>
    </main>
  );
}
