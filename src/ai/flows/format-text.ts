'use server';

/**
 * @fileOverview AI agent that formats text for clarity and style.
 *
 * - formatText - A function that handles the text formatting process.
 * - FormatTextInput - The input type for the formatText function.
 * - FormatTextOutput - The return type for the formatText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const FormatTextInputSchema = z.object({
  text: z.string().describe('The text to format.'),
});
export type FormatTextInput = z.infer<typeof FormatTextInputSchema>;

const FormatTextOutputSchema = z.object({
  formattedText: z.string().describe('The formatted text.'),
});
export type FormatTextOutput = z.infer<typeof FormatTextOutputSchema>;

export async function formatText(input: FormatTextInput): Promise<FormatTextOutput> {
  return formatTextFlow(input);
}

const formatTextPrompt = ai.definePrompt({
  name: 'formatTextPrompt',
  input: {schema: FormatTextInputSchema},
  output: {schema: FormatTextOutputSchema},
  prompt: `You are an expert editor. Reformat the following text for clarity, style, and grammar.

  Correct any spelling mistakes, fix awkward phrasing, and improve sentence structure, but do not alter the core meaning of the text.
  
  Return the full, formatted text.
  
  Text to Format:
  {{text}}`,
});

const formatTextFlow = ai.defineFlow(
  {
    name: 'formatTextFlow',
    inputSchema: FormatTextInputSchema,
    outputSchema: FormatTextOutputSchema,
  },
  async input => {
    const {output} = await formatTextPrompt(input);
    return output!;
  }
);
