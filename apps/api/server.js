const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const OpenAI = require('openai');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const { ProcessInputSchema, ProcessOutputSchema } = require('../../packages/shared/schemas');

const app = express();
const port = Number(process.env.PORT || 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.use(morgan('dev'));
app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

function stripCodeFences(text) {
  return String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

function parseModelOutput(text) {
  const cleaned = stripCodeFences(text);
  try {
    const parsed = JSON.parse(cleaned);
    const checked = ProcessOutputSchema.safeParse(parsed);
    return checked.success ? checked.data : null;
  } catch {
    return null;
  }
}

function buildPrompt(input) {
  const keepList = input.keepUntranslated || [];
  return [
    'You are Language Barrier Buster.',
    'Task:',
    '- Detect the language of inputText.',
    '- Translate inputText into userLanguage.',
    '- Generate a response in BOTH userLanguage and original detected language using the requested tone.',
    '- If keepUntranslated contains terms, keep those terms unchanged in all translated text where they appear.',
    '',
    'Rules:',
    '- Return strict JSON only (no markdown).',
    '- Return exactly these keys and no extras:',
    '{"detectedLanguage":"string","inputInUserLanguage":"string","responseInUserLanguage":"string","responseInOriginalLanguage":"string"}',
    '',
    `userLanguage: ${input.userLanguage}`,
    `tone: ${input.tone}`,
    `keepUntranslated: ${JSON.stringify(keepList)}`,
    `inputText: ${input.inputText}`
  ].join('\n');
}

async function generateOutput(input) {
  if (!openai) {
    throw new Error('OPENAI_API_KEY is not configured.');
  }

  const first = await openai.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'Return strictly valid JSON for the requested schema.'
      },
      {
        role: 'user',
        content: buildPrompt(input)
      }
    ]
  });

  const firstText = first.choices?.[0]?.message?.content || '';
  const parsedFirst = parseModelOutput(firstText);
  if (parsedFirst) {
    return parsedFirst;
  }

  const second = await openai.chat.completions.create({
    model,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'Fix invalid JSON. Return only valid JSON with keys: detectedLanguage, inputInUserLanguage, responseInUserLanguage, responseInOriginalLanguage.'
      },
      {
        role: 'user',
        content: `Original request:\n${buildPrompt(input)}\n\nInvalid JSON output to fix:\n${firstText}`
      }
    ]
  });

  const secondText = second.choices?.[0]?.message?.content || '';
  const parsedSecond = parseModelOutput(secondText);
  if (parsedSecond) {
    return parsedSecond;
  }

  throw new Error('Model returned invalid JSON twice.');
}

app.post('/api/lbb/process', async (req, res) => {
  const parsedInput = ProcessInputSchema.safeParse(req.body);
  if (!parsedInput.success) {
    return res.status(400).json({
      error: 'Invalid request body.',
      details: parsedInput.error.flatten()
    });
  }

  if (!openai) {
    return res.status(500).json({
      error: 'OPENAI_API_KEY is missing on the API server.'
    });
  }

  try {
    const output = await generateOutput(parsedInput.data);
    return res.json(output);
  } catch (error) {
    console.error(error);
    return res.status(502).json({
      error: 'Failed to process request with OpenAI.'
    });
  }
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});