import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>Sign in to Conexus to build your agents.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full">Continue with Google</Button>
        </CardContent>
      </Card>
    </div>
  );
}
