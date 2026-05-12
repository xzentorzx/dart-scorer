import Link from "next/link";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SignInForm } from "@/app/(auth)/sign-in/sign-in-form";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const params = await searchParams;
  const created = params.created === "1";

  return (
    <main className="grid min-h-screen place-items-center bg-muted/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <SignInForm created={created} />
        </CardContent>
        <CardFooter className="justify-between text-sm">
          <span>No account yet?</span>
          <Button variant="link" asChild>
            <Link href="/sign-up">Create one</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
