# 🍳 Dynamic Meal Planner & Cooking To-Do (FastAPI + React + Pydantic AI)

A modern full-stack web application featuring a **FastAPI backend** running a **Pydantic AI agent** to generate personalized recipes, and a **React frontend** built on Vite with dark/light themes, budget gauges, dynamic serving multipliers, substitutions sliders, and shopping checklists.

---

## 📂 Project Architecture

```
PromptWarsWarmUp/
├── backend/
│   ├── .env                 # Environment variables (API Keys)
│   ├── agent.py             # Pydantic AI Recipe Generator Agent
│   ├── main.py              # FastAPI Web Application & CORS Setup
│   └── requirements.txt     # Python Dependencies
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── App.jsx          # React Application Dashboard UI
│       ├── index.css        # Responsive Theme Styles & AI Animations
│       └── main.jsx         # Render Entrypoint
└── README.md                # Project Launch Guide
```

---

## 🚀 How to Run the Application

### 1. Start the FastAPI Backend
First, navigate into the backend folder, configure your API keys, and run the server.

1. Open your terminal in `backend/`:
   ```bash
   cd backend
   ```
2. *(Optional)* Edit `.env` to configure your API keys:
   *   If you have a Gemini API key: Set `GOOGLE_API_KEY=your_key` in `.env`.
   *   If you want to use a local model: Start Ollama and pull Gemma 3 (`ollama pull gemma3:4b`). The agent will detect Ollama locally and use it!
   *   *Note: If no model is configured or running, the backend automatically falls back to an offline local preset database, meaning the app will always function.*
3. Run the FastAPI dev server:
   ```bash
   python main.py
   ```
   *FastAPI runs at **[http://localhost:8000](http://localhost:8000)**. You can check the documentation at `/docs`.*

### 2. Start the React Frontend
Next, start the Vite development server for the React app.

1. Open a new terminal in `frontend/`:
   ```bash
   cd frontend
   ```
2. Start Vite:
   ```bash
   npm run dev
   ```
   *Vite runs at **[http://localhost:5173](http://localhost:5173)**.*

---

## 🧠 Pydantic AI Agent Integration

*   **Pydantic Schema Validation**: The agent utilizes custom Pydantic schemas (`Recipe`, `Ingredient`, `Substitution`) to force the LLM to output structured recipe JSON data.
*   **Automatic Model Resolution**:
    1. Looks for a Google Gemini API key (`GOOGLE_API_KEY`).
    2. Falls back to a local Ollama server running Gemma 3 (`gemma3:4b`).
    3. Falls back to a preset database if no LLM is running, ensuring the user experience is bulletproof.
*   **Dynamic Generation UI**: Click **"Generate with Pydantic AI"** on any meal slot, type your preferences (e.g., *"spicy vegetarian"*, *"high protein keto"*), select a budget tier (Low, Mid, Premium), and the agent will compile a matching recipe in seconds.
