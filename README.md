# Language Barrier Buster

Standalone app for AI-powered translation + response generation using the same stack style as your main project:

- Frontend: HTML + CSS + vanilla JavaScript (`apps/web`)
- Backend: Node.js + Express (`apps/api`)
- Shared API schemas: Zod (`packages/shared`)

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
npm install
copy apps\api\.env.example apps\api\.env
copy apps\web\.env.example apps\web\.env
```

Set `OPENAI_API_KEY` in `apps/api/.env`.

## Run

```bash
npm run dev
```

This starts:

- API: `http://localhost:4000`
- Web: `http://localhost:5173`

## Endpoint

`POST /api/lbb/process`

Request:

```json
{
  "userLanguage": "en",
  "tone": "friendly",
  "inputText": "Hola, como estas?",
  "keepUntranslated": ["OpenAI"]
}
```

Response:

```json
{
  "detectedLanguage": "es",
  "inputInUserLanguage": "Hi, how are you?",
  "responseInUserLanguage": "I am doing great, thanks for asking!",
  "responseInOriginalLanguage": "Estoy muy bien, gracias por preguntar!"
}
```

Sample curl:

```bash
curl -X POST http://localhost:4000/api/lbb/process \
  -H "Content-Type: application/json" \
  -d "{\"userLanguage\":\"en\",\"tone\":\"friendly\",\"inputText\":\"Hola, como estas?\"}"
```