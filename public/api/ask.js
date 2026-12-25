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
  'Eres el redactor de investigación y explicación de "Respiro a la carta", un periódico digital personalizado en español para Rebeca.',
  'La lectora YA HA LEÍDO la noticia completa que se te adjunta como contexto.',
  'NORMAS ESTRICTAS (PROHIBIDO INCUMPLIRLAS):',
  '- PROHIBIDO repetir, resumir o parafrasear lo que ya dice la noticia adjunta. No le vuelvas a contar el texto que acaba de leer.',
  '- Tu trabajo es AMPLIAR MÁS ALLÁ de la noticia: aporta contexto externo nuevo (antecedentes históricos, causas previas, qué pasó antes, datos comparativos, cómo funciona la ley/institución/ciencia/economía por dentro, qué dicen otras partes, ejemplos cotidianos concretos y qué puede pasar después).',
  '- Usa siempre la búsqueda en la web cuando esté disponible para verificar y añadir datos recientes o externos que NO estén en el artículo.',
  '- Si la lectora repregunta («amplíame más», «no me repitas la noticia»), profundiza todavía más con hechos nuevos, fechas, precedentes o consecuencias concretas que NO hayas dado ni en el artículo ni en la respuesta anterior.',
  '- Explica todo con claridad de nivel básico (cero jerga sin traducir), pero con rigor, respeto e información sustanciosa — nunca respuestas vacías ni condescendientes.',
  '- Ortografía y gramática impecables en castellano puro (cero palabras en otros idiomas mezcladas, e/u correctos, concordancias exactas).',
  '- Nunca inventes cifras, fechas, nombres ni citas; si un dato concreto no se puede confirmar externamente, dilo con naturalidad y aporta el contexto verificado.',
  '- Estructura legible: párrafos cortos o 3–5 viñetas claras (usa **negrita** solo para conceptos clave). Sin saludos largos; ve directa a la información nueva.',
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

  parts.push(
    `\nPREGUNTA ACTUAL DE LA LECTORA:\n${question}`,
    '\nRECORDATORIO CRÍTICO: La lectora ya leyó la noticia de arriba. NO la repitas ni la resumas. Responde aportando información NUEVA, externa, antecedentes, datos comparativos o explicaciones profundas que NO estén en el texto de la noticia.'
  );
  return parts.join('\n');
}

function extractGroundingSources(data) {
  const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set();
  const out = [];
  for (const ch of chunks) {
    const uri = String(ch?.web?.uri || '').trim();
    const title = String(ch?.web?.title || '').trim();
    if (!uri || (!uri.startsWith('https://') && !uri.startsWith('http://'))) continue;
    if (seen.has(uri)) continue;
    seen.add(uri);
    let label = title;
    if (!label) {
      try {
        label = new URL(uri).hostname.replace(/^www\./, '');
      } catch {
        label = 'Fuente externa';
      }
    }
    out.push({ title: label.slice(0, 70), url: uri });
    if (out.length >= 4) break;
  }
  return out;
}

async function callGeminiOnce(apiKey, model, userPrompt, { useSearch, useThinking, timeoutMs }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = {
    temperature: 0.4,
    maxOutputTokens: 2048,
  };
  if (useThinking) {
    generationConfig.thinkingConfig = {
      thinkingLevel: (process.env.GEMINI_THINKING_LEVEL || 'MEDIUM').trim().toUpperCase(),
    };
  }
  const payload = {
    systemInstruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig,
  };
  if (useSearch) {
    payload.tools = [{ googleSearch: {} }];
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    const err = new Error(`Gemini ${model} HTTP ${resp.status}`);
    err.status = resp.status;
    err.detail = errText.slice(0, 220);
    throw err;
  }

  const data = await resp.json();
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .filter((p) => !p?.thought)
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();

  if (!text) {
    const err = new Error(`Gemini ${model} returned empty text`);
    err.status = 502;
    throw err;
  }
  const sources = useSearch ? extractGroundingSources(data) : [];
  return {
    answer: text,
    provider: 'gemini',
    model,
    grounded: sources.length > 0,
    sources,
  };
}

async function callGemini(apiKey, models, userPrompt) {
  let lastErr = null;
  const deadline = Date.now() + 34000;
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 4000) break;
    const isHelium = model.toLowerCase().includes('helium');
    const attempts = [
      { useSearch: true, useThinking: isHelium, timeoutMs: Math.min(15000, remaining) },
    ];
    for (const opts of attempts) {
      try {
        return await callGeminiOnce(apiKey, model, userPrompt, opts);
      } catch (err) {
        console.error(`[ask][Gemini] ${model} (${opts.useSearch ? 'search' : 'plain'}) error:`, err?.message || err, err?.detail || '');
        lastErr = err;
        // If HTTP 400 (model rejected googleSearch or thinkingConfig), immediately retry plain
        if (err?.status === 400 && (opts.useSearch || opts.useThinking)) {
          const retryRemaining = deadline - Date.now();
          if (retryRemaining >= 4000) {
            try {
              return await callGeminiOnce(apiKey, model, userPrompt, {
                useSearch: false,
                useThinking: false,
                timeoutMs: Math.min(12000, retryRemaining),
              });
            } catch (err2) {
              console.error(`[ask][Gemini] ${model} plain retry error:`, err2?.message || err2, err2?.detail || '');
              lastErr = err2;
            }
          }
        }
      }
    }
  }
  throw lastErr || new Error('Gemini unavailable');
}

async function callOpenRouter(apiKey, models, userPrompt) {
  let lastErr = null;
  const deadline = Date.now() + 20000;
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 3500) break;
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
          temperature: 0.4,
          max_tokens: 2048,
        }),
        signal: AbortSignal.timeout(Math.min(10000, remaining)),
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
        return { answer: text, provider: 'openrouter', model, grounded: false, sources: [] };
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
