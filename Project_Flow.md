# EduGenie Project Flow Diagram

This document illustrates the structural communication pathway and full-stack runtime lifecycle of the EduGenie application, tracing data states from the frontend client to SQLite and Google's Gemini models.

---

## 🗺️ Architectural Flow

```mermaid
graph TD
    %% Define styles
    classDef client fill:#e0f2fe,stroke:#0284c7,stroke-width:2px;
    classDef server fill:#f3e8ff,stroke:#7c3aed,stroke-width:2px;
    classDef database fill:#f0fdf4,stroke:#16a34a,stroke-width:2px;
    classDef ai fill:#fff7ed,stroke:#ea580c,stroke-width:2px;

    %% Client Layers
    A[login.html / Glass UI] -->|1. Submit Login| B[login.js Auth Engine]
    B -->|2. Valid Session| C[index.html Study Suite]
    C -->|3. Trigger AI Tab Request| D[script.js Controller]
    
    %% Backend Layer (FastAPI / Express)
    D -->|4. HTTP REST Request with JWT| E[Backend App server.ts / main.py]
    
    %% Middleware Auth & DB check
    E -->|5. Verify Account| F[(SQLite Database / Users Table)]
    F -->|6. OK / Session Verified| E
    
    %% Gemini Core
    E -->|7. Load Prompt config & Query| G[Google Gemini API gemini-3.5-flash]
    G -->|8. Structured JSON Response| E
    
    %% Database Session logging
    E -->|9. Save history logs| H[(SQLite Database / History Table)]
    
    %% Update Dashboard UI
    E -->|10. JSON payloads| D
    D -->|11. Format & render HTML elements| C
    
    class A,B,C,D client;
    class E server;
    class F,H database;
    class G ai;
```

---

## 🔄 Detailed Step-by-Step Lifecycle

1. **Authentication Gate**: 
   - When a student visits `index.html`, the browser runs an immediate authentication token check. If empty, the user is redirected to the modern glassmorphism `login.html` screen.
   - Upon submitting verified credentials, a token is issued, and they are redirected to the study dashboard.

2. **Educational Task Trigger**:
   - The student clicks an AI suite tab (e.g. *AI Quiz*) and submits a study topic (e.g. *Pythagoras Theorem*).
   - A loading animation is triggered immediately to guide attention.

3. **Rest API Request**:
   - The client-side controller (`script.js`) launches a structured POST request containing the user email, token, topic, and difficulty configuration parameters to the server.

4. **AI Generation (Gemini API Integration)**:
   - The backend server validates the API key, compiles the system prompt context, and queries the **Gemini 3.5 Flash** model.
   - For quizzes and roadmaps, a strict **JSON Schema** is requested and generated at runtime.

5. **Local Session Persistence**:
   - Once Gemini returns the study answer, the server synchronously writes a transaction record containing the prompt type, query, and response snippet into the SQLite `history` database.

6. **Client Render**:
   - The client parses the return payload. For quizzes, it hides the config form and dynamically populates the workspace with 10 interactively gradable MCQs. For roadmaps, it draws custom vertical timeline nodes.
