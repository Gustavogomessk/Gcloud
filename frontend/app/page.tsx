import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-[350px]">
        <CardContent className="p-6 flex flex-col gap-4">
          <h1 className="text-xl font-semibold">GCloud</h1>
          <p className="text-sm text-muted-foreground">
            Cloud pessoal em desenvolvimento
          </p>
          <Button>Entrar</Button>
        </CardContent>
      </Card>
    </main>
  );
}
