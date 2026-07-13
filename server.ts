import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// --- Simple Local JSON Mock Database ---
const DB_FILE = path.join(process.cwd(), "database.json");

interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

interface HistoryItem {
  id: string;
  email: string;
  prompt_type: string;
  prompt: string;
  response: string;
  created_at: string;
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], history: [] }, null, 2));
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
  } catch (err) {
    return { users: [], history: [] };
  }
}

function writeDB(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Pre-create a demo student user so login works instantly
const initialDB = readDB();
if (initialDB.users.length === 0) {
  initialDB.users.push({
    id: "1",
    name: "Demo Student",
    email: "student@edugenie.com",
    password_hash: "password", // plain comparison for simplicity
    created_at: new Date().toISOString()
  });
  writeDB(initialDB);
}

// --- Gemini Client Initializer ---
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// --- API ROUTES ---

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Authenticate / Login
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ detail: "Email and password are required" });
    return;
  }

  const db = readDB();
  const user = db.users.find((u: User) => u.email.toLowerCase() === email.toLowerCase());

  if (user && user.password_hash === password) {
    res.json({
      token: "jwt-demo-token-" + user.id,
      name: user.name,
      email: user.email
    });
  } else {
    res.status(401).json({ detail: "Invalid Email or Password" });
  }
});

// Sign Up
app.post("/api/signup", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ detail: "Email and password are required" });
    return;
  }

  const db = readDB();
  const exists = db.users.some((u: User) => u.email.toLowerCase() === email.toLowerCase());

  if (exists) {
    res.status(400).json({ detail: "Email already registered" });
    return;
  }

  const name = email.split("@")[0];
  const newUser: User = {
    id: String(db.users.length + 1),
    name: name.charAt(0).toUpperCase() + name.slice(1),
    email: email.toLowerCase(),
    password_hash: password,
    created_at: new Date().toISOString()
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({
    token: "jwt-demo-token-" + newUser.id,
    name: newUser.name,
    email: newUser.email
  });
});

// Save study history
app.post("/api/history", (req, res) => {
  const { email, prompt_type, prompt, response } = req.body;
  if (!email || !prompt_type || !prompt || !response) {
    res.status(400).json({ detail: "Missing historical data" });
    return;
  }

  const db = readDB();
  const item: HistoryItem = {
    id: String(Date.now()),
    email: email.toLowerCase(),
    prompt_type,
    prompt,
    response,
    created_at: new Date().toISOString()
  };

  db.history.push(item);
  writeDB(db);
  res.json({ status: "saved" });
});

// Get study history
app.get("/api/history", (req, res) => {
  const email = req.query.email as string;
  if (!email) {
    res.status(400).json({ detail: "Email query param required" });
    return;
  }

  const db = readDB();
  const filtered = db.history.filter((h: HistoryItem) => h.email.toLowerCase() === email.toLowerCase());
  res.json(filtered.slice(-15)); // return last 15 items
});

// Save user feedback / contact message
app.post("/api/feedback", (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    res.status(400).json({ detail: "Name, email, and message are required." });
    return;
  }

  try {
    const db = readDB();
    if (!db.feedback) {
      db.feedback = [];
    }
    db.feedback.push({
      id: String(Date.now()),
      name,
      email,
      message,
      created_at: new Date().toISOString()
    });
    writeDB(db);

    res.json({ status: "success", message: "Message sent successfully! Thank you for contacting EduGenie." });
  } catch (err: any) {
    res.status(500).json({ detail: "Failed to save feedback on server." });
  }
});

// Helper to perform Gemini API requests with retry and fallback
async function generateContentWithRetryAndFallback(params: any, maxRetries = 3): Promise<any> {
  const modelsToTry = [params.model || "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  const uniqueModels = Array.from(new Set(modelsToTry.filter(Boolean)));
  let lastError: any = null;

  for (const currentModel of uniqueModels) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[Gemini API] Querying model ${currentModel} (Attempt ${attempt}/${maxRetries})...`);
        const response = await ai.models.generateContent({
          ...params,
          model: currentModel
        });
        return response;
      } catch (err: any) {
        lastError = err;
        
        let errorMessage = "";
        if (err && typeof err === "object") {
          errorMessage = err.message || JSON.stringify(err);
        } else {
          errorMessage = String(err);
        }

        const isTransient = 
          errorMessage.includes("503") || 
          errorMessage.includes("UNAVAILABLE") || 
          errorMessage.includes("429") || 
          errorMessage.includes("high demand") || 
          errorMessage.includes("RESOURCE_EXHAUSTED") ||
          errorMessage.includes("spikes in demand") ||
          errorMessage.includes("overloaded");

        const isOverloadedOrUnavailable =
          errorMessage.includes("503") ||
          errorMessage.includes("UNAVAILABLE") ||
          errorMessage.includes("high demand") ||
          errorMessage.includes("spikes in demand") ||
          errorMessage.includes("overloaded");

        // If the model is specifically overloaded/unavailable, do not keep retrying it.
        // Immediately try the next model in our list to minimize latency and provide a fast response.
        if (isOverloadedOrUnavailable) {
          console.log(`[Gemini API] Model ${currentModel} is busy or overloaded. Falling back to next available model...`);
          break; // Break the attempt loop to move to the next model immediately
        }

        if (isTransient && attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 500; // 1000ms, 2000ms, etc.
          console.log(`[Gemini API] Model ${currentModel} returned busy status (Attempt ${attempt}). Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          console.log(`[Gemini API] Finished trying model ${currentModel} at attempt ${attempt}. Transitioning to fallback...`);
          break; // Try fallback model
        }
      }
    }
  }

  // Only log a proper error if all fallbacks are completely exhausted and we have no more options
  console.error(`[Gemini API] All fallback models were exhausted. Final message: ${lastError?.message || lastError}`);
  throw lastError || new Error("Failed to contact Gemini API after trying all fallback models.");
}

// 1. Ask Q&A Chatbot
app.post("/api/ask", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    res.status(400).json({ detail: "Prompt is required" });
    return;
  }

  try {
    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are EduGenie, an engaging and highly-educated study assistant. Answer questions clearly, providing step-by-step logic, clear headings, and analogical references. Be precise and clean."
      }
    });

    res.json({ response: response.text || "No reply from assistant." });
  } catch (err: any) {
    console.error("Gemini Error:", err);
    res.status(500).json({ detail: err.message || "Failed to contact Gemini API." });
  }
});

// 2. Concept Explainer
app.post("/api/explain", async (req, res) => {
  const { topic, grade_level } = req.body;
  if (!topic || !grade_level) {
    res.status(400).json({ detail: "Topic and grade level are required" });
    return;
  }

  let prompt = `Please explain the concept of "${topic}". `;
  if (grade_level === "5") {
    prompt += `Target audience is a 5th grader. Use simple vocabulary, analogies, stories, and simple explanations with zero technical jargon.`;
  } else if (grade_level === "10") {
    prompt += `Target audience is a 10th grade student. Use normal academic language, practical everyday examples, and structured breakdown.`;
  } else if (grade_level === "college") {
    prompt += `Target audience is a College student. Use rich academic definitions, structured core mechanisms, and real-world implementation depth.`;
  } else {
    prompt += `Target audience is an Expert. Provide an extremely technical, rigorous deep-dive with formal definitions, advanced concepts, equations (if applicable), and theoretical foundations.`;
  }

  try {
    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert educator capable of tailoring lectures perfectly to any audience level. Structure the output clearly."
      }
    });

    res.json({ explanation: response.text || "No explanation compiled." });
  } catch (err: any) {
    res.status(500).json({ detail: err.message });
  }
});

// 3. Summarizer
app.post("/api/summarize", async (req, res) => {
  const { text, format } = req.body;
  if (!text || !format) {
    res.status(400).json({ detail: "Text and format are required" });
    return;
  }

  let instruction = "Summarize the following text.";
  if (format === "bullet") {
    instruction = "Create a structured, detailed bullet points outline of the main takeaways, hierarchies, and themes of this material.";
  } else if (format === "executive") {
    instruction = "Create a clean, dense executive summary paragraph highlighting the key value proposition and primary arguments.";
  } else if (format === "flashcards") {
    instruction = "Transform the material into 5 structured Flashcard Q&A combinations, formatted neatly.";
  }

  try {
    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: `Text: ${text}\n\nTask: ${instruction}`,
      config: {
        systemInstruction: "You are a master academic summarizer. Focus purely on accurate extraction of information, without adding unsolicited opinions."
      }
    });

    res.json({ summary: response.text || "Failed to generate summary." });
  } catch (err: any) {
    res.status(500).json({ detail: err.message });
  }
});

// 4. AI Quiz Generator (Structured JSON Schema)
app.post("/api/quiz", async (req, res) => {
  const { topic, difficulty } = req.body;
  if (!topic) {
    res.status(400).json({ detail: "Topic is required" });
    return;
  }

  try {
    const prompt = `Generate exactly 10 Multiple Choice Questions (MCQs) testing knowledge on "${topic}" with a difficulty level of "${difficulty}". Ensure each question has exactly 4 options, a correct answer index, and a clear explanation.`;

    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionText: { type: Type.STRING, description: "The statement of the question." },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Exactly 4 options representing multiple choice answers."
                  },
                  correctAnswerIndex: { type: Type.INTEGER, description: "The 0-based index of the correct option (0-3)." },
                  explanation: { type: Type.STRING, description: "An informative explanation detailing why this is correct." }
                },
                required: ["questionText", "options", "correctAnswerIndex", "explanation"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);
  } catch (err: any) {
    console.error("Quiz Generator Error:", err);
    res.status(500).json({ detail: err.message || "Failed to compile the quiz json." });
  }
});

// 5. Personalized Learning Path Roadmap (Structured JSON)
app.post("/api/learning-path", async (req, res) => {
  const { topic } = req.body;
  if (!topic) {
    res.status(400).json({ detail: "Topic is required" });
    return;
  }

  try {
    const prompt = `Map out a complete step-by-step master sequence learning path roadmap for the subject "${topic}". Include 4 distinct sequential mastery phases (Beginner, Intermediate, Advanced, Mastery) with descriptions and study objectives.`;

    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            roadmap: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phase: { type: Type.STRING, description: "The timeline milestone or level, e.g. 'Beginner Phase'." },
                  title: { type: Type.STRING, description: "The topic focus for this milestone." },
                  description: { type: Type.STRING, description: "A high-level overview of what the student will learn." },
                  objectives: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "3 structured action points representing study objectives."
                  }
                },
                required: ["phase", "title", "description", "objectives"]
              }
            }
          },
          required: ["roadmap"]
        }
      }
    });

    const parsedRoadmap = JSON.parse(response.text || "{}");
    res.json(parsedRoadmap);
  } catch (err: any) {
    console.error("Roadmap Generator Error:", err);
    res.status(500).json({ detail: err.message || "Failed to generate roadmap." });
  }
});

// --- Static Client Files Serving ---
app.use(express.static(path.join(process.cwd(), "frontend")));

// Serve login page
app.get("/login", (req, res) => {
  res.sendFile(path.join(process.cwd(), "frontend", "login.html"));
});

// Serve index page
app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), "frontend", "index.html"));
});

app.get("*", (req, res) => {
  res.sendFile(path.join(process.cwd(), "frontend", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`EduGenie live-server running on http://localhost:${PORT}`);
});
