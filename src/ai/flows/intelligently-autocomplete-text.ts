// Implemented the Genkit flow for intelligent text autocompletion, allowing users to write faster.

'use server';

/**
 * @fileOverview A text autocompletion AI agent.
 *
 * - intelligentlyAutocompleteText - A function that handles the text autocompletion process.
 * - IntelligentlyAutocompleteTextInput - The input type for the intelligentlyAutocompleteText function.
 * - IntelligentlyAutocompleteTextOutput - The return type for the intelligentlyAutocompleteText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentlyAutocompleteTextInputSchema = z.object({
  partialText: z
    .string()
    .describe("The partial text that the user has already typed."),
  documentContext: z
    .string()
    .optional()
    .describe('The full document content to provide context.'),
});
export type IntelligentlyAutocompleteTextInput = z.infer<typeof IntelligentlyAutocompleteTextInputSchema>;

const IntelligentlyAutocompleteTextOutputSchema = z.object({
  completedText: z
    .string()
    .describe("The completed text, with the autocompletion added."),
});
export type IntelligentlyAutocompleteTextOutput = z.infer<typeof IntelligentlyAutocompleteTextOutputSchema>;

export async function intelligentlyAutocompleteText(input: IntelligentlyAutocompleteTextInput): Promise<IntelligentlyAutocompleteTextOutput> {
  return intelligentlyAutocompleteTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'intelligentlyAutocompleteTextPrompt',
  input: {schema: IntelligentlyAutocompleteTextInputSchema},
  output: {schema: IntelligentlyAutocompleteTextOutputSchema},
  prompt: `You are an AI writing assistant. Your goal is to continue writing the document from where the user left off.
You have been given the full document for context.
Based on the provided text, continue writing the next sentence or paragraph.
Return ONLY the new text you have generated. Do not include the original text.

Document Context:
{{#if documentContext}}
  {{documentContext}}
{{else}}
  No additional context provided.
{{/if}}

Start of User's Text:
{{{partialText}}}
  `,
});

const intelligentlyAutocompleteTextFlow = ai.defineFlow(
  {
    name: 'intelligentlyAutocompleteTextFlow',
    inputSchema: IntelligentlyAutocompleteTextInputSchema,
    outputSchema: IntelligentlyAutocompleteTextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
