exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const { problem } = JSON.parse(event.body || '{}');

    if (!process.env.GEMINI_API_KEY) {
      console.error("Missing GEMINI_API_KEY environment variable.");
      return {
        statusCode: 500,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ response: "Server configuration error: API key missing." })
      };
    }

    const prompt = `You are a warm, practical study coach for college students.
A student has described a productivity or study problem.
Give them 3-4 specific, actionable tips they can use TODAY — not vague advice.
Be encouraging and direct. Use emojis sparingly (1-2 max).
Keep response under 280 words.
End with one sentence that hints the full system is in the Student Productivity Playbook but don't be pushy about it.
Format: short intro sentence, then numbered tips (1. 2. 3.), then closing sentence.

Student's problem: ${problem}`;

    const apiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 400,
            temperature: 0.7
          }
        })
      }
    );

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      console.error("Gemini API Error:", data);
      return {
        statusCode: apiResponse.status,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ 
          response: data.error?.message || "Error communicating with AI service." 
        })
      };
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text 
      || 'Sorry, something went wrong generating advice. Please try again.';

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ response: text })
    };

  } catch (err) {
    console.error("Function Handler Error:", err);
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ response: "Unexpected server error. Please try again." })
    };
  }
};
