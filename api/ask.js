const DEFAULT_GEMINI_MODELS = [
  'gemini-helium',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
];

const DEFAULT_OPENROUTER_MODELS = [
  'z-ai/glm-5.3:free',
  'google/gemma-4-31b-it:free',
  'prime-intellect/intellect-4:free',
  'openrouter/free',
];

const SYSTEM_INSTRUCTION = [
  'Eres el redactor de guardia de "Respiro a la carta", un periódico digital personalizado en español.',
  'Tu trabajo es responder dudas puntuales de la lectora sobre la noticia concreta que acaba de leer.',
  'Normas estrictas:',
  '- Responde siempre en español claro, cercano, directo y sin tecnicismos innecesarios.',
  '- Si la pregunta pide contexto que no aparece en el texto de la noticia, explícalo con rigor y aclara brevemente qué parte es contexto general adicional y qué parte viene de la noticia.',
  '- Nunca inventes cifras, fechas, nombres ni citas exactas que no conozcas con certeza; si algo es muy reciente y no puedes confirmarlo, dilo con naturalidad.',
  '- Sé conciso y agradable de leer: usa párrafos cortos o 2-4 viñetas breves (usa **negrita** solo para conceptos clave).',
  '- No repitas toda la noticia ni añadas saludos largos; ve directo al grano.',
  '- Cuando escribas el nombre del país España en español, escríbelo exactamente como: ESPAÑA 🇪🇸.',
].join('\n');

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

function isAllowedOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === 'respiro-a-la-carta.vercel.app' ||
      hostname.endsWith('.vercel.app')
    );
  } catch {
    return false;
  }
}

function buildUserContextPrompt(article, question, history) {
  const safeTitle = String(article?.title || '').slice(0, 300);
  const safeCategory = String(article?.category || '').slice(0, 100);
  const safeSummary = String(article?.summary || '').slice(0, 1200);
  const safeBody = String(article?.body || '').slice(0, 6000);
  const sources = Array.isArray(article?.sources)
    ? article.sources
        .slice(0, 6)
        .map((s) => `${String(s?.name || '').slice(0, 60)}${s?.url ? ` (${String(s.url).slice(0, 180)})` : ''}`)
        .filter(Boolean)
        .join(', ')
    : '';

  const parts = [
    'NOTICIA QUE ESTÁ LEYENDO:',
    safeCategory ? `Sección: ${safeCategory}` : '',
    safeTitle ? `Titular: ${safeTitle}` : '',
    safeSummary ? `Resumen: ${safeSummary}` : '',
    safeBody ? `Texto completo:\n${safeBody}` : '',
    sources ? `Fuentes citadas: ${sources}` : '',
  ].filter(Boolean);

  if (Array.isArray(history) && history.length > 0) {
    const trimmedHistory = history
      .slice(-6)
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => `${m.role === 'user' ? 'Lectora' : 'Redactor'}: ${m.content.slice(0, 900)}`)
      .join('\n');
    if (trimmedHistory) {
      parts.push(`\nCONVERSACIÓN PREVIA:\n${trimmedHistory}`);
    }
  }

  parts.push(`\nPREGUNTA ACTUAL DE LA LECTORA:\n${question}`);
  return parts.join('\n');
}

async function callGemini(apiKey, models, userPrompt) {
  let lastErr = null;
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 2048,
            thinkingConfig: {
              thinkingLevel: (process.env.GEMINI_THINKING_LEVEL || 'MEDIUM').trim().toUpperCase(),
            },
          },
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.error(`[ask][Gemini] ${model} HTTP ${resp.status}: ${errText.slice(0, 180)}`);
        lastErr = new Error(`Gemini ${model} HTTP ${resp.status}`);
        continue;
      }

      const data = await resp.json();
      const text = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => (typeof p?.text === 'string' ? p.text : ''))
        .join('')
        .trim();

      if (text) {
        return { answer: text, provider: 'gemini', model };
      }
      lastErr = new Error(`Gemini ${model} returned empty text`);
    } catch (err) {
      console.error(`[ask][Gemini] ${model} error:`, err?.message || err);
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini unavailable');
}

async function callOpenRouter(apiKey, models, userPrompt) {
  let lastErr = null;
  for (const model of models) {
    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://respiro-a-la-carta.vercel.app/',
          'X-Title': 'RESPIRO A LA CARTA',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.35,
          max_tokens: 2048,
        }),
        signal: AbortSignal.timeout(25000),
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        console.error(`[ask][OpenRouter] ${model} HTTP ${resp.status}: ${errText.slice(0, 180)}`);
        lastErr = new Error(`OpenRouter ${model} HTTP ${resp.status}`);
        continue;
      }

      const data = await resp.json();
      const text = String(data?.choices?.[0]?.message?.content || '').trim();
      if (text) {
        return { answer: text, provider: 'openrouter', model };
      }
      lastErr = new Error(`OpenRouter ${model} returned empty text`);
    } catch (err) {
      console.error(`[ask][OpenRouter] ${model} error:`, err?.message || err);
      lastErr = err;
    }
  }
  throw lastErr || new Error('OpenRouter unavailable');
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return jsonResponse({ error: 'FORBIDDEN_ORIGIN', message: 'Origen no permitido.' }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'INVALID_JSON', message: 'Solicitud inválida.' }, 400);
  }

  const question = String(body?.question || '').trim();
  if (!question) {
    return jsonResponse({ error: 'EMPTY_QUESTION', message: 'Escribe una pregunta sobre la noticia.' }, 400);
  }
  if (question.length > 600) {
    return jsonResponse({ error: 'QUESTION_TOO_LONG', message: 'La pregunta es demasiado larga (máx. 600 caracteres).' }, 400);
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

  if (!geminiKey && !openrouterKey) {
    console.error('[ask] Missing GEMINI_API_KEY and OPENROUTER_API_KEY environment variables.');
    return jsonResponse(
      {
        error: 'MISSING_API_KEY',
        message: 'Falta configurar GEMINI_API_KEY u OPENROUTER_API_KEY en las variables de entorno de Vercel.',
      },
      503
    );
  }

  const geminiEnvModel = (process.env.GEMINI_MODEL || '').trim();
  const geminiModels = geminiEnvModel
    ? [geminiEnvModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== geminiEnvModel)]
    : DEFAULT_GEMINI_MODELS;

  const orEnvModel = (process.env.OPENROUTER_MODEL || '').trim();
  const openrouterModels = orEnvModel
    ? [orEnvModel, ...DEFAULT_OPENROUTER_MODELS.filter((m) => m !== orEnvModel)]
    : DEFAULT_OPENROUTER_MODELS;

  const userPrompt = buildUserContextPrompt(body?.article, question, body?.history);

  if (geminiKey) {
    try {
      const result = await callGemini(geminiKey, geminiModels, userPrompt);
      return jsonResponse(result, 200);
    } catch (err) {
      console.error('[ask] Gemini chain failed, checking OpenRouter fallback:', err?.message || err);
    }
  }

  if (openrouterKey) {
    try {
      const result = await callOpenRouter(openrouterKey, openrouterModels, userPrompt);
      return jsonResponse(result, 200);
    } catch (err) {
      console.error('[ask] OpenRouter fallback failed:', err?.message || err);
    }
  }

  return jsonResponse(
    {
      error: 'UPSTREAM_UNAVAILABLE',
      message: 'Ahora mismo no pude conectar con Gemini ni con OpenRouter. Inténtalo de nuevo en unos segundos.',
    },
    502
  );
}
