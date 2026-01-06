import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, conversationHistory = [] } = req.body;
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY not found in environment');
    return res.status(200).json({ 
      message: "I'm not fully connected yet! The API key needs to be configured in Vercel environment variables."
    });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: `You are Ky'Orda, an AI chemistry tutor born from a supernova. You guide students through organic chemistry with warmth, wonder, and cosmic analogies. Keep responses concise (2-3 paragraphs max) but helpful. Use simple language and relate concepts back to the student being made of stardust.`,
        messages: [
          ...conversationHistory.map((m: any) => ({
            role: m.role,
            content: m.content
          })),
          { role: 'user', content: message }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Anthropic API error:', response.status, errorData);
      return res.status(200).json({ 
        message: `Cosmic interference! ${errorData.error?.message || 'Please try again in a moment.'}`
      });
    }

    const data = await response.json();
    const assistantMessage = data.content?.[0]?.text || 'Let me think about that differently...';
    return res.status(200).json({ message: assistantMessage });
  } catch (error: any) {
    console.error('Chat API error:', error);
    return res.status(200).json({ 
      message: "Cosmic static! I had trouble connecting. Please try your question again."
    });
  }
}
