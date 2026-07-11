# 🚀 FastAPI Backend Application

import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List

# Local imports
from agent import generate_recipe, Recipe, PRESET_RECIPES, is_ollama_running, WeeklyPlanOutput, generate_weekly_plan


app = FastAPI(
    title="CulinaryPlanner API",
    description="Backend API powered by FastAPI and Pydantic AI to plan meals, calculate budgets, and generate recipes dynamically.",
    version="1.0.0"
)

# Enable CORS for frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request schema for generation endpoint
class GenerateRecipeRequest(BaseModel):
    meal_type: str  # breakfast, lunch, dinner
    preferences: Optional[str] = ""
    budget_tier: Optional[str] = "mid"  # low, mid, premium

# Response schema for presets
class PresetsResponse(BaseModel):
    breakfast: List[Recipe]
    lunch: List[Recipe]
    dinner: List[Recipe]

@app.get("/api/health")
async def health_check():
    google_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    ollama_active = is_ollama_running()
    
    agent_status = "inactive"
    if google_key:
        agent_status = "gemini-active"
    elif ollama_active:
        agent_status = f"ollama-active ({os.getenv('OLLAMA_MODEL', 'gemma3:4b')})"
        
    return {
        "status": "healthy",
        "agent_backend": agent_status,
        "google_key_configured": bool(google_key),
        "local_ollama_active": ollama_active
    }

@app.get("/api/recipes/presets", response_model=PresetsResponse)
async def get_presets():
    """
    Returns preconfigured recipes to load in the frontend on first load.
    """
    try:
        # Convert dictionary presets to model instances for validation
        return PresetsResponse(
            breakfast=[Recipe(**r) for r in PRESET_RECIPES["breakfast"]],
            lunch=[Recipe(**r) for r in PRESET_RECIPES["lunch"]],
            dinner=[Recipe(**r) for r in PRESET_RECIPES["dinner"]]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load presets: {str(e)}")

@app.post("/api/recipes/generate", response_model=Recipe)
async def generate_new_recipe(request: GenerateRecipeRequest):
    """
    Generates a recipe dynamically based on slot, preferences, and budget constraints.
    Utilizes Pydantic AI agent with LLM or local Ollama model.
    """
    if request.meal_type.lower() not in ["breakfast", "lunch", "dinner"]:
        raise HTTPException(
            status_code=400, 
            detail="Invalid meal_type. Must be breakfast, lunch, or dinner."
        )
    
    try:
        recipe = await generate_recipe(
            meal_type=request.meal_type,
            preferences=request.preferences,
            budget_tier=request.budget_tier
        )
        return recipe
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Agent recipe generation failed: {str(e)}"
        )

class GenerateWeeklyPlanRequest(BaseModel):
    weekly_budget: float
    preferences: Optional[str] = ""

@app.post("/api/recipes/weekly", response_model=WeeklyPlanOutput)
async def generate_weekly_meal_plan(request: GenerateWeeklyPlanRequest):
    """
    Generates a full weekly meal plan (Monday to Sunday) containing breakfast, lunch, and dinner
    customized to a weekly budget and preferences.
    """
    try:
        plan = await generate_weekly_plan(
            weekly_budget=request.weekly_budget,
            preferences=request.preferences
        )
        return plan
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Agent weekly plan generation failed: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
