'use client';

import React, { useState, useTransition } from 'react';
import { generateWritingSuggestions, Suggestion } from '@/ai/flows/generate-writing-suggestions';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Editor, EditorRef } from '@/components/editor';
import { Header } from '@/components/header';
import { WandSparkles, Wrench } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const initialContent = `
<h1 class="font-headline">Welcome to Lexica</h1>
<p>This is your new AI-powered text editor, designed to enhance your writing productivity. It's built with Tiptap for a rich text editing experience.</p>
<p>Here are some things you can try:</p>
<ul>
  <li><p><strong>Select text</strong> to see a bubble menu with options to <strong>Summarize</strong> or <strong>Paraphrase</strong>.</p></li>
  <li><p>Type some text and click the <strong>Get Suggestions</strong> button on the right to see AI-powered writing advice.</p></li>
  <li><p>Start typing and wait for a moment to see an AI auto-completion suggestion. Press <code>Tab</code> to accept it.</p></li>
</ul>
<p>Enjoy a clean, modern interface with a light theme, soft teal accents, and ample white space to help you focus.</p>
`;

export default function Home() {
  const [content, setContent] = useState<string>(initialContent);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isPending, startTransition] = useTransition();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { toast } = useToast();
  const editorRef = React.useRef<EditorRef>(null);

  const handleGetSuggestions = () => {
    startTransition(async () => {
      try {
        const result = await generateWritingSuggestions({ text: content });
        setSuggestions(result.suggestions);
      } catch (error) {
        console.error('Error generating suggestions:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to generate writing suggestions.',
        });
      }
    });
  };

  const applySuggestion = (suggestion: Suggestion) => {
    if (editorRef.current) {
      editorRef.current.replaceText(suggestion.original, suggestion.suggestion);
      // Remove the applied suggestion from the list
      setSuggestions((prev) => prev.filter((s) => s.original !== suggestion.original));
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header>
        <AlertDialog open={showSuggestions} onOpenChange={setShowSuggestions}>
          <AlertDialogTrigger asChild>
            <Button onClick={handleGetSuggestions}>
              <WandSparkles className="mr-2 h-4 w-4" />
              Get Suggestions
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-headline flex items-center gap-2">
                <WandSparkles className="text-accent" />
                AI Writing Suggestions
              </AlertDialogTitle>
              <AlertDialogDescription>
                Here are some suggestions to improve your text. Apply them as you see fit.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <ScrollArea className="max-h-96 pr-4 border rounded-lg p-4">
              {isPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="space-y-3">
                  {suggestions.map((suggestion, index) => (
                    <li
                      key={index}
                      className="bg-secondary/50 p-3 rounded-md text-sm text-secondary-foreground flex flex-col gap-2"
                    >
                      <p>{suggestion.explanation}</p>
                      <div className="flex items-center justify-between gap-2">
                        <code className="text-xs bg-background/50 px-2 py-1 rounded-md">
                          <span className="text-red-500 line-through">{suggestion.original}</span>
                          <span className="text-green-500 ml-2">{suggestion.suggestion}</span>
                        </code>
                        <Button size="sm" variant="outline" onClick={() => applySuggestion(suggestion)}>
                          <Wrench className="w-4 h-4 mr-2" />
                          Fix it
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center text-muted-foreground py-12">
                  <p>No suggestions found. Your text looks great!</p>
                </div>
              )}
            </ScrollArea>
            <AlertDialogFooter>
              <AlertDialogCancel>Close</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Header>
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6">
        <div className="bg-card rounded-lg shadow-sm">
          <Editor
            ref={editorRef}
            content={content}
            onUpdate={({ editor }) => {
              setContent(editor.getHTML());
            }}
          />
        </div>
      </main>
    </div>
  );
}
