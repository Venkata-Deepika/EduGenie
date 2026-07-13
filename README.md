# EduGenie – Google Gemini Powered Learning Assistant

EduGenie is an advanced, production-ready AI-powered study companion designed for students, self-learners, and educators. Leveraging Google's state-of-the-art **Gemini 3.5 Flash** model, EduGenie streamlines study cycles by deconstructing hard theories, generating interactive quizzes, compiling content outlines, mapping sequential roadmaps, and storing study session histories.

---

## 🎨 Visual Identity & Core Theme
EduGenie features a modern, ultra-clean **Blue & White Glassmorphic Interface** that supports fluent transitions between **Dark Mode** and **Light Mode**. Generous negative space, clean "Space Grotesk" headings, and a smooth fluid floating aesthetic make the study dashboard eye-safe and highly engaging.

---

## 🚀 Key Features

1. **AI Question Answering (Ask AI)**: Type any question (e.g. *"Which is the largest ocean?"*) to get step-by-step explanations instantly.
2. **Concept Explanation (Explainer)**: Break down concepts for different target grade levels (5th Grade, 10th Grade, College, or Expert Deep Dives).
3. **AI Content Summarizer**: Convert research papers, chapters, or textbook pastes into bullet lists, executive summaries, or study flashcards.
4. **AI quiz Generator (MCQs)**: Input any topic to generate exactly **10 interactive multiple-choice questions** with active grading and feedback.
5. **Personalized Roadmaps**: Enter a master skill (e.g. *"SQL"*) to outline a structured timeline across Beginner, Intermediate, and Advanced milestones.
6. **Study History Tracking**: Review and reload past educational queries automatically saved in a persistent database.
7. **Secure Login Authentication**: Modern glass-styled login screen requiring validated user login, password visibility toggles, and "Remember Me" credentials.

---

## 💻 Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, ES6 JavaScript, Tailwind CSS (via Tailwind Engine), Lucide Icons.
- **Backend (Node.js Workspace - Live Preview)**: Express.js, TypeScript (`tsx`), `@google/genai` modern SDK.
- **Backend (Python - Export Ready)**: FastAPI, Uvicorn, SQLite database, SQLalchemy ORM.
- **AI Engine**: Google Gemini API (`gemini-3.5-flash`).
- **Database**: SQLite persistent store (User profiles, History lists).

---

## 📂 Project Folder Structure

```
EduGenie/
├── README.md                 # Project documentation
├── requirements.txt          # Python dependencies
├── .env.example              # Secret key placeholders
├── server.ts                 # Full-stack Node.js live Express server
├── database.json             # Local live JSON database storage
├── frontend/                 # Client UI files
│   ├── login.html            # Blue/White glassmorphic login screen
│   ├── login.css             # Login animation & styling parameters
│   ├── login.js              # Password show/hide & authentication
│   ├── index.html            # Main study dashboard & landing layout
│   ├── style.css             # Main styling, dark mode setup, scrollbars
│   └── script.js             # API integrations & MCQ grading engine
└── backend/                  # Python FastAPI API files
    ├── main.py               # REST route declarations
    ├── database.py           # SQLite connection pools
    ├── models.py             # User and history schemas (SQLAlchemy)
    ├── schemas.py            # Pydantic request models
    ├── crud.py               # Database write/read statements
    ├── ai.py                 # Python Gemini SDK setup
    └── config.py             # dotenv config loaders
```

---

## 🛠️ Installation & Setup

### Running with Node.js & Express (Immediate Workspace)
To start the live sandbox development server:
```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the live app!

### Running with Python & FastAPI (Production Server)
To run the project locally using Python:
1. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
2. Install the python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Create a `.env` file in the root directory and specify your Google Gemini key:
   ```env
   GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY"
   ```
4. Run the Uvicorn FastAPI server:
   ```bash
   uvicorn backend.main:app --reload --port 8000
   ```
The FastAPI documentation will be interactive at [http://localhost:8000/docs](http://localhost:8000/docs).

---

## 🔑 Login Instructions
1. When you first launch the app, you will be redirected to the secure glass login screen (`login.html`).
2. **Demo Credentials**:
   - **Email**: `student@edugenie.com`
   - **Password**: `password`
3. Click "Log In" or toggle "Create Account" to register a custom student profile!

---

## 📡 API Endpoints

- `GET /health` or `/api/health`: Health status.
- `POST /api/login`: Validates user and issues a login token.
- `POST /api/signup`: Registers a new student account.
- `POST /api/ask`: Fast Q&A educational chatbot.
- `POST /api/explain`: Concept Explainer with Grade-level tailoring.
- `POST /api/summarize`: Outline, Executive, or Flashcard summarizations.
- `POST /api/quiz`: Generates 10 multiple-choice questions in strict JSON.
- `POST /api/learning-path`: Sequential roadmaps timeline roadmap generator.
- `GET /api/history`: Returns historical study sessions list.

---

## 🔮 Future Scope
- **Interactive Audio Lectures**: Convert text-based deconstructed explanations into natural sounding TTS podcasts using Gemini's audio modalities.
- **Collaborative Group Study Rooms**: Real-time study canvas and quiz lobbies supporting live classmate grading competition.
- **Offline Sync**: Implement client-side Service Workers to allow offline text summarization and local quiz grading using cached datasets.

---

## 📝 License
Distributed under the Apache-2.0 License. See `LICENSE` for details.
