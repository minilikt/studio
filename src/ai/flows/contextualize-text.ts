// This file is machine-generated - edit at your own risk!

'use server';

/**
 * @fileOverview A flow that generates writing suggestions for the user as they type,
 * using the full document as context.
 *
 * - contextualizeText - A function that generates writing suggestions.
 * - ContextualizeTextInput - The input type for the contextualizeText function.
 * - ContextualizeTextOutput - The return type for the contextualizeText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ContextualizeTextInputSchema = z.object({
  text: z.string().describe('The text to generate writing suggestions for.'),
  documentContext: z
    .string()
    .optional()
    .describe('The full document content to provide context.'),
});
export type ContextualizeTextInput = z.infer<typeof ContextualizeTextInputSchema>;

const SuggestionSchema = z.object({
  original: z.string().describe('The original text snippet with an error.'),
  suggestion: z.string().describe('The suggested improvement for the text.'),
  explanation: z.string().describe('A brief explanation of why the change is suggested.'),
});

const ContextualizeTextOutputSchema = z.object({
  suggestions: z.array(SuggestionSchema).describe('The writing suggestions.'),
});
export type ContextualizeTextOutput = z.infer<typeof ContextualizeTextOutputSchema>;
export type Suggestion = z.infer<typeof SuggestionSchema>;


export async function contextualizeText(
  input: ContextualizeTextInput
): Promise<ContextualizeTextOutput> {
  return contextualizeTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'contextualizeTextPrompt',
  input: {schema: ContextualizeTextInputSchema},
  output: {schema: ContextualizeTextOutputSchema},
  prompt: `You are an AI writing assistant. Your goal is to provide writing suggestions to improve the clarity, grammar, and style of the given text.

You have been provided with the full document for context. Analyze the provided text within the context of the full document and provide a list of suggestions. For each suggestion, provide the original text snippet to be replaced, the suggested replacement, and a brief explanation.

Full Document Context:
{{#if documentContext}}
  {{documentContext}}
{{else}}
  No additional context provided.
{{/if}}

Text to Analyze:
{{text}}

Please limit the suggestions to 5 items.
  `,
});

const contextualizeTextFlow = ai.defineFlow(
  {
    name: 'contextualizeTextFlow',
    inputSchema: ContextualizeTextInputSchema,
    outputSchema: ContextualizeTextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
