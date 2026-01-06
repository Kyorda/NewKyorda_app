import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text, voice = 'nova' } = req.body;
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'OpenAI API key not configured' });
  }

  if (!text || text.length > 4096) {
    return res.status(400).json({ error: 'Text is required and must be under 4096 characters' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: text,
        voice: voice, // nova, alloy, echo, fable, onyx, shimmer
        response_format: 'mp3',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('OpenAI TTS error:', response.status, errorData);
      return res.status(response.status).json({ 
        error: errorData.error?.message || 'TTS generation failed' 
      });
    }

    // Get the audio as a buffer
    const audioBuffer = await response.arrayBuffer();
    
    // Convert to base64 for easy frontend consumption
    const base64Audio = Buffer.from(audioBuffer).toString('base64');
    
    return res.status(200).json({ 
      audio: base64Audio,
      format: 'mp3'
    });
  } catch (error: any) {
    console.error('TTS API error:', error);
    return res.status(500).json({ error: `TTS failed: ${error.message}` });
  }
}
