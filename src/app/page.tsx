'use client';

import React, { useState, useTransition } from 'react';
import { generateWritingSuggestions } from '@/ai/flows/generate-writing-suggestions';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Editor } from '@/components/editor';
import { Header } from '@/components/header';
import { WandSparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const initialContent = `
<h1 class="font-headline">Welcome to Lexica</h1>
<p>This is your new AI-powered text editor, designed to enhance your writing productivity. It's built with Tiptap for a rich text editing experience.</p>
<p>Here are some things you can try:</p>
<ul>
  <li><p><strong>Select text</strong> to see a bubble menu with options to <strong>Summarize</strong> or <strong>Paraphrase</strong>.</p></li>
  <li><p>Type some text and click the <strong>Get Suggestions</strong> button on the right to see AI-powered writing advice.</p></li>
  <li><p>Press <code>Tab</code> at the end of a sentence for an <strong>AI auto-completion</strong>.</p></li>
</ul>
<p>Enjoy a clean, modern interface with a light theme, soft teal accents, and ample white space to help you focus.</p>
`;

export default function Home() {
  const [content, setContent] = useState<string>(initialContent);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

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

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-lg shadow-sm">
          <Editor
            content={content}
            onUpdate={({ editor }) => {
              setContent(editor.getHTML());
            }}
          />
        </div>
        <aside className="lg:col-span-1 h-fit lg:sticky top-24">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="font-headline flex items-center gap-2">
                <WandSparkles className="text-accent" />
                <span>AI Writing Assistant</span>
              </CardTitle>
              <CardDescription>
                Get suggestions to improve your text.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96 pr-4">
                {isPending ? (
                  <div className="space-y-4">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : suggestions.length > 0 ? (
                  <ul className="space-y-3">
                    {suggestions.map((suggestion, index) => (
                      <li
                        key={index}
                        className="bg-secondary/50 p-3 rounded-md text-sm text-secondary-foreground"
                      >
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center text-muted-foreground py-12">
                    <p>Click the button below to analyze your document and get writing suggestions.</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleGetSuggestions}
                disabled={isPending}
                className="w-full"
              >
                {isPending ? 'Analyzing...' : 'Get Suggestions'}
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </main>
    </div>
  );
}
