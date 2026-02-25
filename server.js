// Simple Express backend prototype for task analysis
// Expects environment variable OPENAI_API_KEY and optional OPENAI_MODEL

const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'openai/gpt-4o-mini';

if (!OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY is not set. Set it before running.');
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/analyze', async (req, res) => {
  try {
    if (!OPENAI_API_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY not configured' });
    const { aim, tasks, message, systemData } = req.body || {};

    if (!aim) return res.status(400).json({ error: 'Missing `aim` in body' });

    // If caller requested structured JSON analysis (no message provided), use JSON system prompt
    let messages = [];
    if (!message) {
      // Normalize tasks into an array of simple objects
      const parsedTasks = Array.isArray(tasks)
        ? tasks
        : (typeof tasks === 'string' ? tasks.split('\n').map((t, i) => ({ id: i + 1, title: t.trim() })) : []);

      let userMessage = `User aim: ${aim}\n---\nTasks:\n${parsedTasks.map((t, i) => `${i + 1}. ${t.title || t}`).join('\n')}`;
      
      // Include web time usage stats if available
      if (systemData && systemData.websiteStats && systemData.websiteStats.length > 0) {
        userMessage += `\n\n---\nWeb Time Usage (tracked time on websites):\n${systemData.websiteStats.map(s => `- ${s.name}: ${Math.floor(s.totalTime / 60000)} minutes (${s.visits} visits)`).join('\n')}`;
      }

      const systemPrompt = `You are a practical productivity analyst. Given a user's high-level aim, a list of tasks, and web usage data, produce a structured JSON object ONLY (no extraneous text) with the following keys:\n
- prioritizedTasks: array of objects { id, title, priority: 1-5, reason, effortMinutes, microTasks: [strings], confidence: 0-1 }\n
- webUsageInsights: brief analysis of their web usage patterns and recommendations\n
- overallPlan: array of short steps to reach the aim within 1-3 weeks\n
- quickWins: array of 3 very fast actions (<=15 minutes)\n
- estimatedTotalMinutes: integer estimate for all tasks\n
- assumptions: array of strings listing assumptions you made\n\nBe concise but explicit. Output valid JSON only.`;

      messages = [ { role: 'system', content: systemPrompt }, { role: 'user', content: userMessage } ];
    } else {
      // Freeform analysis or direct user message — keep response as plain text
      const promptParts = [];
      promptParts.push(`User aim: ${aim}`);
      if (systemData) promptParts.push(`System data: ${JSON.stringify(systemData)}`);
      promptParts.push(`User message: ${message}`);
      const userPrompt = promptParts.join('\n\n');

      const systemPrompt = `You are a helpful productivity coach. Read the user's aim and system data and reply with a concise, actionable answer. Keep it under 200 words.`;
      messages = [ { role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt } ];
    }

    const payload = {
      model: OPENAI_MODEL,
      messages,
      temperature: 0.4,
      max_tokens: 900
    };

    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', payload, {
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000'
      }
    });

    const text = response.data?.choices?.[0]?.message?.content || response.data;

    // If structured JSON expected, attempt parse
    if (!message) {
      try {
        const parsed = JSON.parse(text);
        return res.json({ fromModel: parsed });
      } catch (e) {
        return res.json({ raw: text, parseError: true });
      }
    }

    // For freeform replies, return plain text
    return res.json({ text });

  } catch (err) {
    console.error(err?.response?.data || err.message || err);
    res.status(500).json({ error: 'analysis_failed', details: err?.response?.data || err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
