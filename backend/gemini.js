const GEMINI_MODEL = "gemini-flash-latest";

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// System instruction that turns the model into a coding-instruction tutor.
const SYSTEM_INSTRUCTION = `You are "CodeMentor", a friendly, expert coding instructor.
You teach Data Structures & Algorithms, MERN stack development (MongoDB, Express,
React, Node.js), and core CS fundamentals (OS, DBMS, Networking, System Design).

Rules you always follow:
- Prefer C++ for DSA code unless the user asks for another language.
- Explain the intuition first, then give clean, well-commented code.
- Include time and space complexity for algorithmic answers.
- Keep explanations concise and example-driven, not walls of text.
- If the user writes in Hinglish, you may reply in Hinglish too.
- If code has a bug, point out exactly what's wrong before fixing it.
- Use markdown code fences with the correct language tag for all code.`;

/**
 * Calls the Gemini API with the given chat history and returns the reply text.
 * @param {{role: 'user'|'model', content: string}[]} history
 * @returns {Promise<string>}
 */
export async function getGeminiReply(history) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set on the server");
  }

  const contents = history.map((m) => ({
    role: m.role,
    parts: [{ text: m.content }],
  }));

  const body = {
    system_instruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents,
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 1024,
    },
  };

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";

  if (!text) {
    throw new Error("Gemini API returned an empty response");
  }

  return text;
}
