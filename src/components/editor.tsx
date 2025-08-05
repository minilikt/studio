'use client';

import { type Editor as EditorClass, useEditor, EditorContent, BubbleMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Extension, EditorState } from '@tiptap/core';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { Plugin, PluginKey } from 'prosemirror-state';
import React, { useState, useTransition, useImperativeHandle, forwardRef, useCallback, useRef, useEffect } from 'react';

import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  MessageSquareQuote,
  BookText,
  WandSparkles,
  LoaderCircle,
} from 'lucide-react';
import { Toggle } from '@/components/ui/toggle';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';

import { intelligentlyAutocompleteText } from '@/ai/flows/intelligently-autocomplete-text';
import { summarizeText } from '@/ai/flows/summarize-text';
import { paraphraseText } from '@/ai/flows/paraphrase-text';

type EditorProps = {
  content: string;
  onUpdate: ({ editor }: { editor: EditorClass }) => void;
};

export type EditorRef = {
  replaceText: (original: string, replacement: string) => void;
};

// Debounce function
const debounce = (func: (...args: any[]) => void, delay: number) => {
  let timeout: NodeJS.Timeout;
  return (...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), delay);
  };
};

const AutocompleteExtension = (
  setCompletion: (completion: string | null) => void,
  getCompletion: () => string | null,
  isPending: boolean
) => Extension.create({
  name: 'autocomplete',

  addProseMirrorPlugins() {
    const fetchCompletion = async (state: EditorState) => {
      const { doc, selection } = state;
      const { from, to } = selection;
      if (from !== to) { // Don't fetch if there's a selection
        setCompletion(null);
        return;
      }

      const text = doc.textBetween(0, from, "\n");
      if (!text.trim()) {
        setCompletion(null);
        return;
      }
      
      try {
        const result = await intelligentlyAutocompleteText({ partialText: text });
        if (result.completedText) {
          setCompletion(result.completedText);
        } else {
          setCompletion(null);
        }
      } catch (e) {
        console.error(e);
        setCompletion(null);
      }
    };

    const debouncedFetch = debounce(fetchCompletion, 750);

    return [
      new Plugin({
        key: new PluginKey('autocomplete-listener'),
        view: () => ({
          update: (view, prevState) => {
            const docChanged = !prevState.doc.eq(view.state.doc);
            const selectionChanged = !prevState.selection.eq(view.state.selection);
            
            if (docChanged || selectionChanged) {
              setCompletion(null);
              if (docChanged) {
                 if (!isPending) debouncedFetch(view.state);
              }
            }
          }
        })
      }),
      new Plugin({
        key: new PluginKey('autocomplete-widget'),
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            set = set.map(tr.mapping, tr.doc);

            const completion = getCompletion();
            const { selection } = tr;

            if (completion && selection.empty) {
              const widget = Decoration.widget(selection.from, () => {
                const span = document.createElement('span');
                span.className = 'suggestion-widget';
                span.textContent = completion;
                return span;
              });
              set = DecorationSet.create(tr.doc, [widget]);
            } else {
              set = DecorationSet.empty;
            }

            return set;
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});

const EditorToolbar = ({ editor }: { editor: EditorClass | null }) => {
  if (!editor) return null;

  const toggleConfigs = [
    { id: 'bold', icon: Bold, action: () => editor.chain().focus().toggleBold().run() },
    { id: 'italic', icon: Italic, action: () => editor.chain().focus().toggleItalic().run() },
    { id: 'strike', icon: Strikethrough, action: () => editor.chain().focus().toggleStrike().run() },
  ];

  const headingConfigs = [
    { id: 'heading1', icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), level: 1 },
    { id: 'heading2', icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), level: 2 },
  ];
  
  const listConfigs = [
    { id: 'bulletList', icon: List, action: () => editor.chain().focus().toggleBulletList().run() },
    { id: 'orderedList', icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run() },
    { id: 'blockquote', icon: Quote, action: () => editor.chain().focus().toggleBlockquote().run() },
  ];

  return (
    <div className="border border-input bg-transparent rounded-t-lg p-2 flex items-center gap-1 flex-wrap">
      {toggleConfigs.map(config => (
        <Toggle key={config.id} size="sm" pressed={editor.isActive(config.id)} onPressedChange={config.action}><config.icon className="h-4 w-4" /></Toggle>
      ))}
      <Separator orientation="vertical" className="h-6 mx-1" />
      {headingConfigs.map(config => (
        <Toggle key={config.id} size="sm" pressed={editor.isActive('heading', { level: config.level })} onPressedChange={config.action}><config.icon className="h-4 w-4" /></Toggle>
      ))}
      <Separator orientation="vertical" className="h-6 mx-1" />
      {listConfigs.map(config => (
        <Toggle key={config.id} size="sm" pressed={editor.isActive(config.id)} onPressedChange={config.action}><config.icon className="h-4 w-4" /></Toggle>
      ))}
    </div>
  );
};

export const Editor = forwardRef<EditorRef, EditorProps>(({ content, onUpdate }, ref) => {
  const [aiResult, setAiResult] = useState('');
  const [aiAction, setAiAction] = useState<'summarize' | 'paraphrase' | null>(null);
  const [isAiActionPending, startAiActionTransition] = useTransition();
  const { toast } = useToast();

  const [completion, setCompletion] = useState<string | null>(null);
  const completionRef = useRef(completion);
  useEffect(() => {
    completionRef.current = completion;
  }, [completion]);

  const [isAutocompletePending, startAutocompleteTransition] = useTransition();

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Write something amazing...',
      }),
      AutocompleteExtension(setCompletion, () => completionRef.current, isAutocompletePending),
    ],
    content: content,
    onUpdate: onUpdate,
    editorProps: {
      attributes: {
        class: 'prose dark:prose-invert focus:outline-none leading-relaxed',
      },
      handleKeyDown: (view, event) => {
        if (event.key === 'Tab' && completionRef.current) {
          event.preventDefault();
          view.dispatch(view.state.tr.insertText(completionRef.current));
          setCompletion(null);
          return true;
        }
        return false;
      },
    },
  });

  useImperativeHandle(ref, () => ({
    replaceText(original, replacement) {
      if (!editor) return;
      const originalHTML = editor.getHTML();
      const newHTML = originalHTML.replace(original, replacement);
      editor.commands.setContent(newHTML, true);
    },
  }));

  const getSelectedText = () => {
    if (!editor) return '';
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to);
  };

  const handleAiAction = (action: 'summarize' | 'paraphrase') => {
    if (!editor) return;
    const text = getSelectedText();
    if (!text) {
      toast({ variant: 'destructive', title: 'No text selected' });
      return;
    }
    setAiAction(action);
    startAiActionTransition(async () => {
      try {
        if (action === 'summarize') {
          const result = await summarizeText({ text });
          setAiResult(result.summary);
        } else if (action === 'paraphrase') {
          const result = await paraphraseText({ text });
          setAiResult(result.paraphrasedText);
        }
      } catch (e) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not perform AI action.' });
        setAiAction(null);
      }
    });
  };

  const replaceSelection = () => {
    if (!editor || !aiResult) return;
    editor.chain().focus().insertContent(aiResult).run();
    setAiAction(null);
    setAiResult('');
  };

  return (
    <div className="w-full h-full flex flex-col">
      <EditorToolbar editor={editor} />
      {editor && (
        <BubbleMenu
          editor={editor}
          tippyOptions={{ duration: 100 }}
          className="bg-card border border-border shadow-lg rounded-lg p-1 flex items-center gap-1"
        >
          <Button variant="ghost" size="sm" onClick={() => handleAiAction('summarize')}>
            {isAiActionPending && aiAction === 'summarize' ? <LoaderCircle className="w-4 h-4 animate-spin"/> : <BookText className="w-4 h-4" />}
            <span className="ml-2">Summarize</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleAiAction('paraphrase')}>
             {isAiActionPending && aiAction === 'paraphrase' ? <LoaderCircle className="w-4 h-4 animate-spin"/> : <MessageSquareQuote className="w-4 h-4" />}
            <span className="ml-2">Paraphrase</span>
          </Button>
        </BubbleMenu>
      )}
      <EditorContent editor={editor} className="flex-grow overflow-y-auto rounded-b-lg border-x border-b border-input" />
      
      <AlertDialog open={!!aiAction && !!aiResult} onOpenChange={() => { setAiAction(null); setAiResult(''); }}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-headline flex items-center gap-2">
              <WandSparkles className="text-accent" />
              {aiAction === 'summarize' ? 'Summary' : 'Paraphrased Text'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Here is the AI-generated result. You can copy it or replace your selection.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ScrollArea className="max-h-80 my-4 bg-secondary/50 p-4 rounded-md border">
            {aiResult}
          </ScrollArea>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            {aiAction === 'paraphrase' && <AlertDialogAction onClick={replaceSelection}>Replace Selection</AlertDialogAction>}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});
Editor.displayName = 'Editor';
