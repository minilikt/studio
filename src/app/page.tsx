'use client';

import React, { useState, useTransition, useEffect, useCallback } from 'react';
import { contextualizeText, Suggestion } from '@/ai/flows/contextualize-text';
import { formatText } from '@/ai/flows/format-text';
import { writeWithAi } from '@/ai/flows/write-with-ai';

import { Button } from '@/components/ui/button';
import { Editor, EditorRef } from '@/components/editor';
import { Header } from '@/components/header';
import { WandSparkles, Pilcrow, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const initialContent = `
<h1 class="font-headline">Welcome to Lexica</h1>
<p>This is your new AI-powered text editor, designed to enhance your writing productivity. It's built with Tiptap for a rich text editing experience.</p>
<p>Here are some things you can try:</p>
<ul>
  <li><p>Click the <strong>Write with AI</strong> button in the header to generate text from a prompt.</p></li>
  <li><p><strong>Select text</strong> to see a bubble menu with options to <strong>Summarize</strong> or <strong>Paraphrase</strong>.</p></li>
  <li><p>Type some text and click the <strong>Get Suggestions</strong> button on the right to see AI-powered writing advice.</p></li>
  <li><p>Start typing and wait for a moment to see an AI auto-completion suggestion. Press <code>Tab</code> to accept it.</p></li>
</ul>
<p>Enjoy a clean, modern interface with a light theme, soft teal accents, and ample white space to help you focus.</p>
`;

const DOCUMENT_LOG_KEY = 'documentLog';

export default function Home() {
  const [content, setContent] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const [isFormatting, startFormattingTransition] = useTransition();
  const [isWriting, startWritingTransition] = useTransition();

  const [isWriteDialogOpen, setWriteDialogOpen] = useState(false);
  const [writePrompt, setWritePrompt] = useState('');

  const { toast } = useToast();
  const editorRef = React.useRef<EditorRef>(null);

  useEffect(() => {
    const savedContent = localStorage.getItem(DOCUMENT_LOG_KEY);
    setContent(savedContent || initialContent);
  }, []);

  const handleUpdate = useCallback(({ editor }: { editor: any }) => {
    const html = editor.getHTML();
    setContent(html);
    localStorage.setItem(DOCUMENT_LOG_KEY, html);
  }, []);


  const handleGetSuggestions = () => {
    if (!editorRef.current) return;
    
    startTransition(async () => {
      try {
        const documentContext = localStorage.getItem(DOCUMENT_LOG_KEY) || '';
        const result = await contextualizeText({ text: content, documentContext });
        editorRef.current?.applySuggestions(result.suggestions);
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

  const handleFormatDocument = () => {
    if (!editorRef.current) return;

    startFormattingTransition(async () => {
      try {
        const currentContent = editorRef.current?.getHTML() || '';
        const result = await formatText({ text: currentContent });
        editorRef.current?.setContent(result.formattedText);
      } catch (error) {
        console.error('Error formatting document:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to format the document.',
        });
      }
    });
  };

  const handleWriteWithAi = () => {
    if (!editorRef.current) return;

    startWritingTransition(async () => {
      try {
        const documentContext = localStorage.getItem(DOCUMENT_LOG_KEY) || '';
        const result = await writeWithAi({ prompt: writePrompt, documentContext });
        editorRef.current?.insertContent(result.generatedText);
        setWriteDialogOpen(false);
        setWritePrompt('');
      } catch (error) {
        console.error('Error writing with AI:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to generate text with AI.',
        });
      }
    });
  };

  return (
    <>
      <div className="flex flex-col min-h-screen bg-background">
        <Header>
          <Button onClick={() => setWriteDialogOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" />
            Write with AI
          </Button>
          <Button onClick={handleFormatDocument} disabled={isFormatting}>
            <Pilcrow className="mr-2 h-4 w-4" />
            {isFormatting ? 'Formatting...' : 'Format Document'}
          </Button>
          <Button onClick={handleGetSuggestions} disabled={isPending}>
            <WandSparkles className="mr-2 h-4 w-4" />
            {isPending ? 'Getting Suggestions...' : 'Get Suggestions'}
          </Button>
        </Header>
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6">
          <div className="bg-card rounded-lg shadow-sm">
            <Editor
              ref={editorRef}
              content={content}
              onUpdate={handleUpdate}
            />
          </div>
        </main>
      </div>

      <Dialog open={isWriteDialogOpen} onOpenChange={setWriteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Write with AI</DialogTitle>
            <DialogDescription>
              Enter a prompt and let the AI generate text for you. It will be inserted at your current cursor position.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Textarea
              id="prompt"
              placeholder="e.g., 'Write a short story about a dragon who loves to bake.'"
              value={writePrompt}
              onChange={(e) => setWritePrompt(e.target.value)}
              className="col-span-3"
            />
          </div>
          <DialogFooter>
            <Button
              type="submit"
              onClick={handleWriteWithAi}
              disabled={isWriting || !writePrompt}
            >
              {isWriting ? 'Generating...' : 'Generate Text'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
