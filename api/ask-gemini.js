module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { problem } = req.body || {};

    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(500).json({ response: "API Key missing in environment variables." });
    }

    const prompt = `You are a warm, practical study coach for college students.
A student has described a productivity or study problem.
Give them 3-4 specific, actionable tips they can use TODAY — not vague advice.
Be encouraging and direct. Use emojis sparingly (1-2 max).
Keep response under 280 words.
End with one sentence that hints the full system is in the Student Productivity Playbook but don't be pushy about it.
Format: short intro sentence, then numbered tips (1. 2. 3.), then closing sentence.

Student's problem: ${problem}`;

    const apiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "openrouter/free",
        "messages": [{ "role": "user", "content": prompt }]
      })
    });

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      return res.status(apiResponse.status).json({
        response: data.error?.message || "Error communicating with AI service."
      });
    }

    const text = data.choices?.[0]?.message?.content || "Sorry, something went wrong generating advice.";

    return res.status(200).json({ response: text });

  } catch (err) {
    console.error("Vercel Function Error:", err);
    return res.status(500).json({ response: "Unexpected server error. Please try again." });
  }
};
