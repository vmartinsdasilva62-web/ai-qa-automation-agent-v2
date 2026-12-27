const providers = new Set(['ollama', 'openai']);

export function aiProvider(config) {
  const provider = config.provider || 'ollama';
  if (!providers.has(provider)) throw new Error(`Unsupported AI provider: ${provider}`);
  return provider;
}

export async function generateText(config, prompt, { json = false } = {}) {
  const provider = aiProvider(config);
  const model = config.model || (provider === 'openai'
    ? process.env.OPENAI_MODEL || 'gpt-4o-mini'
    : process.env.OLLAMA_MODEL || 'qwen2.5-coder:3b');
  if (typeof model !== 'string' || !model.trim()) throw new Error('AI model is required');

  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('Set OPENAI_API_KEY in the environment to use OpenAI');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`},
      body: JSON.stringify({
        model,
        messages: [{role: 'user', content: prompt}],
        ...(json ? {response_format: {type: 'json_object'}} : {}),
      }),
      signal: AbortSignal.timeout(180000),
    });
    if (!response.ok) throw new Error(`OpenAI HTTP ${response.status}`);
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) throw new Error('OpenAI returned an empty response');
    return text.trim();
  }

  const response = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({model, prompt, stream: false, ...(json ? {format: 'json'} : {})}),
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) throw new Error(`Ollama HTTP ${response.status}`);
  const data = await response.json();
  if (typeof data.response !== 'string' || !data.response.trim()) throw new Error('Ollama returned an empty response');
  return data.response.trim();
}
