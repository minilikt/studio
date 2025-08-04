import { Cloud, PenSquare } from "lucide-react";

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between h-16 px-4 md:px-6 border-b bg-background/80 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <div className="p-1.5 bg-primary/20 rounded-lg">
          <PenSquare className="h-6 w-6 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold font-headline text-foreground">
          Lexica
        </h1>
      </div>
      <div className="flex items-center gap-4">
        {children}
        <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
          <Cloud className="h-4 w-4" />
          <span>Saving...</span>
        </div>
      </div>
    </header>
  );
}
