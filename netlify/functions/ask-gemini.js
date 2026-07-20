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

    if (!process.env.OPENROUTER_API_KEY) {
      return {
        statusCode: 500,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ response: "API Key missing in environment variables." })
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

    const apiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "meta-llama/llama-3.3-70b-instruct:free",
        "messages": [{ "role": "user", "content": prompt }]
      })
    });

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      return {
        statusCode: apiResponse.status,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ response: data.error?.message || "Error communicating with AI service." })
      };
    }

    const text = data.choices?.[0]?.message?.content || "Sorry, something went wrong generating advice.";

    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ response: text })
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ response: "Unexpected server error. Please try again." })
    };
  }
};
