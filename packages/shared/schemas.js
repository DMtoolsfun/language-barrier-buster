const { z } = require('zod');

const ToneSchema = z.enum(['friendly', 'professional', 'casual']);

const ProcessInputSchema = z.object({
  userLanguage: z.string().min(2, 'userLanguage must be at least 2 characters.'),
  tone: ToneSchema,
  inputText: z.string().min(1, 'inputText is required.'),
  keepUntranslated: z.array(z.string().min(1)).optional()
});

const ProcessOutputSchema = z.object({
  detectedLanguage: z.string().min(1),
  inputInUserLanguage: z.string().min(1),
  responseInUserLanguage: z.string().min(1),
  responseInOriginalLanguage: z.string().min(1)
});

module.exports = {
  ToneSchema,
  ProcessInputSchema,
  ProcessOutputSchema
};