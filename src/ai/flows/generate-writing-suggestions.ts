// This file is machine-generated - edit at your own risk!

'use server';

/**
 * @fileOverview A flow that generates writing suggestions for the user as they type.
 *
 * - generateWritingSuggestions - A function that generates writing suggestions.
 * - GenerateWritingSuggestionsInput - The input type for the generateWritingSuggestions function.
 * - GenerateWritingSuggestionsOutput - The return type for the generateWritingSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateWritingSuggestionsInputSchema = z.object({
  text: z.string().describe('The text to generate writing suggestions for.'),
});
export type GenerateWritingSuggestionsInput = z.infer<typeof GenerateWritingSuggestionsInputSchema>;

const GenerateWritingSuggestionsOutputSchema = z.object({
  suggestions: z.array(z.string()).describe('The writing suggestions.'),
});
export type GenerateWritingSuggestionsOutput = z.infer<typeof GenerateWritingSuggestionsOutputSchema>;

export async function generateWritingSuggestions(
  input: GenerateWritingSuggestionsInput
): Promise<GenerateWritingSuggestionsOutput> {
  return generateWritingSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateWritingSuggestionsPrompt',
  input: {schema: GenerateWritingSuggestionsInputSchema},
  output: {schema: GenerateWritingSuggestionsOutputSchema},
  prompt: `You are an AI writing assistant that provides writing suggestions to improve the clarity, grammar, and style of the given text.

  Provide a list of suggestions for the following text:
  {{text}}

  Please limit the suggestions to 5 items.
  `,
});

const generateWritingSuggestionsFlow = ai.defineFlow(
  {
    name: 'generateWritingSuggestionsFlow',
    inputSchema: GenerateWritingSuggestionsInputSchema,
    outputSchema: GenerateWritingSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
