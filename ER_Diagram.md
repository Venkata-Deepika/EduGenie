# EduGenie ER Diagram

This document describes the SQLite relational schema design used for storing EduGenie's persistent student profile information, study logs, quizzes, and learning path roadmaps.

---

## 📊 Relational Database Design

```mermaid
erDiagram
    USERS {
        int id PK "Auto-increment"
        string name "Student Name"
        string email UK "Student Email (Index)"
        string password_hash "Hashed Credentials"
        datetime created_at "Registration Timestamp"
    }

    HISTORY {
        int id PK "Auto-increment"
        string email FK "User Email (Index)"
        string prompt_type "Ask AI | Explain | Summary | Quiz | Roadmap"
        text prompt "The prompt entered by user"
        text response "The generated reply from Gemini"
        datetime created_at "Session Timestamp"
    }

    USERS ||--o{ HISTORY : "owns study sessions"
```

---

## 📁 SQLite Table Details

### 1. `users` Table
Stores the registered student profile credentials.

| Column Name | Data Type | Key / Attribute | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Uniquely identifies each user. |
| `name` | VARCHAR(100) | NOT NULL | User's display name. |
| `email` | VARCHAR(100) | UNIQUE, INDEX | Email used for authentication. |
| `password_hash` | VARCHAR(255) | NOT NULL | Securely hashed password. |
| `created_at` | DATETIME | DEFAULT current_time | Registration timestamp. |

### 2. `history` Table
Logs all individual deconstructions, questions, summaries, roadmaps, and quiz prompts to provide study analytics.

| Column Name | Data Type | Key / Attribute | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Uniquely identifies each history record. |
| `email` | VARCHAR(100) | FOREIGN KEY (users.email) | Associates the query history with the owner. |
| `prompt_type` | VARCHAR(50) | NOT NULL | Workflow type: "Ask AI", "Explain", "Summary", "Quiz", "Roadmap". |
| `prompt` | TEXT | NOT NULL | The topic name, pasted textbook chunk, or chatbot query. |
| `response` | TEXT | NOT NULL | Full generated output text or metadata indicators. |
| `created_at` | DATETIME | DEFAULT current_time | Timestamp of generation. |
