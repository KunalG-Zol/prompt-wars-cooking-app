# 🍳 Pydantic AI Recipe Generator Agent & Models

import os
import httpx
from typing import List, Optional
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from pydantic_ai import Agent
from pydantic_ai.models.ollama import OllamaModel

load_dotenv()

# --- 1. SCHEMAS FOR STRUCTURED LLM OUTPUT ---

class Substitution(BaseModel):
    name: str = Field(description="Name of the budget-friendly substitute ingredient")
    cost: float = Field(description="Estimated cost of the substitute for the amount needed (in INR)")
    category: str = Field(description="Category of the substitute (e.g. Produce, Pantry, Dairy, Meat/Seafood)")
    notes: str = Field(description="Brief explanation of how to substitute and the savings")

class Ingredient(BaseModel):
    name: str = Field(description="Name of the ingredient")
    amount: float = Field(description="Quantity needed for default servings (2 servings)")
    unit: str = Field(description="Unit of measurement (e.g. pcs, cups, tsp, tbsp, oz, g, can, pinch)")
    category: str = Field(description="Category (e.g. Produce, Pantry, Dairy, Meat/Seafood)")
    cost: float = Field(description="Estimated cost of this ingredient quantity in INR")
    substitution: Optional[Substitution] = Field(None, description="A cheaper or better substitution option if available")

class Recipe(BaseModel):
    id: str = Field(description="Unique URL-friendly slug, e.g. garlic_chicken_pasta")
    name: str = Field(description="Appetizing title of the recipe")
    type: str = Field(description="Meal slot type: breakfast, lunch, or dinner")
    costPerServing: float = Field(description="Total cost per serving (sum of ingredients divided by 2) in INR")
    prepTime: int = Field(description="Total preparation and cooking time in minutes")
    calories: int = Field(description="Calories per serving")
    ingredients: List[Ingredient] = Field(description="List of ingredients needed for 2 servings")
    steps: List[str] = Field(description="Step-by-step cooking instructions")

class DayPlan(BaseModel):
    day: str = Field(description="Name of the day, e.g. Monday, Tuesday, etc.")
    breakfast_recipe_id: str = Field(description="ID of the breakfast recipe selected for this day")
    lunch_recipe_id: str = Field(description="ID of the lunch recipe selected for this day")
    dinner_recipe_id: str = Field(description="ID of the dinner recipe selected for this day")

class WeeklyPlanOutput(BaseModel):
    recipes: List[Recipe] = Field(description="The list of unique recipes generated/used in this weekly plan")
    schedule: List[DayPlan] = Field(description="Exactly 7 day plans from Monday to Sunday")

# --- 2. LOCAL ENVIRONMENT CHECKS ---

def is_ollama_running() -> bool:
    try:
        r = httpx.get("http://localhost:11434/api/tags", timeout=1.0)
        return r.status_code == 200
    except Exception:
        return False

# --- 3. AGENT INITIALIZATION ---

def get_recipe_agent():
    """
    Checks for Google Gemini keys or local Ollama instances to initialize the Pydantic AI agent.
    Falls back to None if no model provider is available.
    """
    google_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    ollama_model = os.getenv("OLLAMA_MODEL")
    
    # 1. Check Google Gemini (Standard cloud option)
    if google_key:
        # Align env variables
        if not os.getenv("GOOGLE_API_KEY"):
            os.environ["GOOGLE_API_KEY"] = google_key
        
        # In recent versions of pydantic_ai, the parameter is output_type (renamed from result_type)
        try:
            return Agent('google:gemini-3.5-flash', output_type=Recipe)
        except TypeError:
            # Fallback for older pydantic-ai versions if installed
            return Agent('google:gemini-3.5-flash', result_type=Recipe)
            
    # 2. Check local Ollama (Local model option)
    elif ollama_model or is_ollama_running():
        model_name = ollama_model or "gemma3:4b"  # Prefer gemma3 since it is installed
        print(f"Pydantic AI: Initializing Ollama model '{model_name}'...")
        try:
            model = OllamaModel(model_name)
            return Agent(model, output_type=Recipe)
        except Exception as e:
            print(f"Failed to initialize Ollama model '{model_name}': {e}")
            try:
                # Try fallback keyword
                model = OllamaModel(model_name)
                return Agent(model, result_type=Recipe)
            except Exception:
                return None
                
    return None

# --- 4. PRESETS FAILSAFE (IF NO LLM RUNNING) ---

PRESET_RECIPES = {
    "breakfast": [
      {
        "id": "fluffy_pancakes",
        "name": "Classic Fluffy Pancakes",
        "type": "breakfast",
        "costPerServing": 120.0,
        "prepTime": 20,
        "calories": 350,
        "ingredients": [
          { "name": "All-Purpose Flour", "amount": 1.5, "unit": "cups", "category": "Pantry", "cost": 24.0 },
          { "name": "Baking Powder", "amount": 3.5, "unit": "tsp", "category": "Pantry", "cost": 8.0 },
          { "name": "Salt", "amount": 1, "unit": "tsp", "category": "Pantry", "cost": 4.0 },
          { "name": "White Sugar", "amount": 1, "unit": "tbsp", "category": "Pantry", "cost": 4.0 },
          { 
            "name": "Milk", 
            "amount": 1.25, 
            "unit": "cups", 
            "category": "Dairy", 
            "cost": 32.0,
            "substitution": {
              "name": "Almond Milk",
              "cost": 48.0,
              "category": "Pantry",
              "notes": "Plant-based alternative, slightly nuttier flavor."
            }
          },
          { 
            "name": "Egg", 
            "amount": 1, 
            "unit": "pcs", 
            "category": "Dairy", 
            "cost": 20.0,
            "substitution": {
              "name": "Applesauce",
              "amount": 0.25,
              "unit": "cup",
              "cost": 12.0,
              "notes": "Excellent vegan binder; makes pancakes slightly denser."
            }
          },
          { "name": "Butter", "amount": 3, "unit": "tbsp", "category": "Dairy", "cost": 28.0 }
        ],
        "steps": [
          "Sift together flour, baking powder, salt, and sugar in a large bowl.",
          "Make a well in the center and pour in the milk, egg, and melted butter; mix until smooth.",
          "Heat a lightly oiled griddle or frying pan over medium-high heat.",
          "Pour or scoop the batter onto the griddle, using approximately 1/4 cup for each pancake.",
          "Brown on both sides and serve hot."
        ]
      },
      {
        "id": "avocado_toast",
        "name": "Avocado Toast with Poached Egg",
        "type": "breakfast",
        "costPerServing": 280.0,
        "prepTime": 12,
        "calories": 420,
        "ingredients": [
          { "name": "Artisanal Bread", "amount": 2, "unit": "slices", "category": "Pantry", "cost": 64.0 },
          { 
            "name": "Ripe Avocado", 
            "amount": 1, 
            "unit": "pcs", 
            "category": "Produce", 
            "cost": 120.0,
            "substitution": {
              "name": "Hummus",
              "cost": 48.0,
              "category": "Pantry",
              "notes": "Savory high-protein spread option, saves ₹72!"
            }
          },
          { "name": "Eggs", "amount": 2, "unit": "pcs", "category": "Dairy", "cost": 40.0 },
          { "name": "Cherry Tomatoes", "amount": 0.5, "unit": "cup", "category": "Produce", "cost": 40.0 }
        ],
        "steps": [
          "Toast bread slices to your desired level of crispness.",
          "In a small bowl, mash the avocado with a pinch of salt, pepper, and olive oil.",
          "Poach the eggs in simmering water for 3-4 minutes until whites are set.",
          "Spread mashed avocado over toast, top with tomatoes and poached eggs."
        ]
      }
    ],
    "lunch": [
      {
        "id": "grilled_cheese_soup",
        "name": "Gourmet Grilled Cheese & Tomato Soup",
        "type": "lunch",
        "costPerServing": 220.0,
        "prepTime": 25,
        "calories": 590,
        "ingredients": [
          { "name": "Sourdough Bread", "amount": 2, "unit": "slices", "category": "Pantry", "cost": 48.0 },
          { "name": "Cheddar Cheese", "amount": 3, "unit": "slices", "category": "Dairy", "cost": 72.0 },
          { "name": "Butter", "amount": 1.5, "unit": "tbsp", "category": "Dairy", "cost": 16.0 },
          { "name": "Canned Crushed Tomatoes", "amount": 1, "unit": "can", "category": "Pantry", "cost": 60.0 },
          { 
            "name": "Heavy Cream", 
            "amount": 0.25, 
            "unit": "cup", 
            "category": "Dairy", 
            "cost": 16.0,
            "substitution": {
              "name": "Coconut Milk",
              "cost": 20.0,
              "category": "Pantry",
              "notes": "Adds dairy-free creaminess with a subtle sweet undertone."
            }
          }
        ],
        "steps": [
          "Sauté minced garlic, pour in crushed tomatoes, and simmer on low for 10 mins.",
          "Blend the tomato soup until smooth, stir in cream, and simmer 5 more mins.",
          "Butter sourdough bread, add cheddar cheese, and grill in a skillet until golden brown."
        ]
      }
    ],
    "dinner": [
      {
        "id": "aglio_olio",
        "name": "Spaghetti Aglio e Olio",
        "type": "dinner",
        "costPerServing": 144.0,
        "prepTime": 15,
        "calories": 510,
        "ingredients": [
          { "name": "Spaghetti Pasta", "amount": 4, "unit": "oz", "category": "Pantry", "cost": 32.0 },
          { "name": "Garlic", "amount": 4, "unit": "cloves", "category": "Produce", "cost": 16.0 },
          { "name": "Extra Virgin Olive Oil", "amount": 3, "unit": "tbsp", "category": "Pantry", "cost": 48.0 },
          { 
            "name": "Parmesan Cheese", 
            "amount": 2, 
            "unit": "tbsp", 
            "category": "Dairy", 
            "cost": 32.0,
            "substitution": {
              "name": "Nutritional Yeast",
              "cost": 16.0,
              "category": "Pantry",
              "notes": "Nutty, cheesy plant-based seasoning, saves ₹16."
            }
          }
        ],
        "steps": [
          "Cook spaghetti in salted water until al dente.",
          "Sauté sliced garlic and red pepper flakes in olive oil until golden brown.",
          "Toss cooked spaghetti in the garlic oil, add pasta water, parsley, and toss.",
          "Top with parmesan cheese."
        ]
      }
    ]
}

# --- 5. GENERATOR FUNCTIONS ---

async def generate_recipe(meal_type: str, preferences: str = "", budget_tier: str = "mid") -> Recipe:
    """
    Generates a recipe using Pydantic AI. Falls back to pre-configured recipes if LLM model is not available.
    """
    meal_type = meal_type.lower()
    if meal_type not in ["breakfast", "lunch", "dinner"]:
        meal_type = "dinner"

    agent = get_recipe_agent()
    
    if agent:
        prompt = (
            f"Generate a unique and realistic recipe for a {meal_type}. "
            f"User preferences: {preferences}. Budget tier: {budget_tier}. "
            f"The recipe must have realistic ingredient costs in INR (Indian Rupees). "
            f"Budget tiers should roughly target these ranges per serving: "
            f"- low: ₹40 to ₹100 per serving "
            f"- mid: ₹100 to ₹250 per serving "
            f"- premium: ₹250+ per serving. "
            f"Include at least one optional, cheaper substitution for a key ingredient to save money. "
            f"Return a fully completed structured Recipe schema."
        )
        try:
            # Pydantic AI asynchronous run
            result = await agent.run(prompt)
            recipe = result.data if hasattr(result, 'data') else result.output
            if recipe and isinstance(recipe, Recipe):
                return recipe
            elif recipe:
                return Recipe(**recipe)
        except Exception as e:
            print(f"Pydantic AI run error: {e}. Falling back to preset recipe.")
    
    # FALLBACK ENGINE
    presets = PRESET_RECIPES.get(meal_type, PRESET_RECIPES["dinner"])
    
    selected = presets[0]
    pref_lower = preferences.lower()
    for preset in presets:
        if preset["name"].lower() in pref_lower or any(i["name"].lower() in pref_lower for i in preset["ingredients"]):
            selected = preset
            break
            
    return Recipe(**selected)

def get_weekly_agent():
    """
    Initializes Pydantic AI agent for weekly plan output format.
    """
    google_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    ollama_model = os.getenv("OLLAMA_MODEL")
    
    if google_key:
        if not os.getenv("GOOGLE_API_KEY"):
            os.environ["GOOGLE_API_KEY"] = google_key
        try:
            return Agent('google:gemini-3.5-flash', output_type=WeeklyPlanOutput)
        except TypeError:
            return Agent('google:gemini-3.5-flash', result_type=WeeklyPlanOutput)
    elif ollama_model or is_ollama_running():
        model_name = ollama_model or "gemma3:4b"
        try:
            model = OllamaModel(model_name)
            return Agent(model, output_type=WeeklyPlanOutput)
        except Exception as e:
            try:
                model = OllamaModel(model_name)
                return Agent(model, result_type=WeeklyPlanOutput)
            except Exception:
                return None
    return None

async def generate_weekly_plan(weekly_budget: float, preferences: str = "") -> WeeklyPlanOutput:
    """
    Generates a weekly meal plan (Monday to Sunday) containing breakfast, lunch, and dinner.
    Failsafe back to preset database if LLM is unavailable.
    """
    agent = get_weekly_agent()
    
    if agent:
        prompt = (
            f"Generate a weekly meal plan (Monday to Sunday) containing breakfast, lunch, and dinner for each day. "
            f"The total weekly budget for all meals (assuming exactly 2 servings per meal, so 2 servings * 21 meals = 42 total servings) is ₹{weekly_budget}. "
            f"Preferences: {preferences}. "
            f"Return a WeeklyPlanOutput schema. The costs for all ingredient items, substitution items, and recipe costPerServing must be in INR (Indian Rupees). "
            f"The total cost for the entire week (the sum of costPerServing * 2 for all 21 meals in the schedule) must be within the budget limit of ₹{weekly_budget}. "
            f"Make sure to reuse recipes across different days to keep the unique recipes list concise (under 8 unique recipes)."
        )
        try:
            result = await agent.run(prompt)
            output = result.data if hasattr(result, 'data') else result.output
            if output and isinstance(output, WeeklyPlanOutput):
                return output
            elif output:
                return WeeklyPlanOutput(**output)
        except Exception as e:
            print(f"Pydantic AI weekly generation error: {e}. Falling back to preset generator.")
            
    # FALLBACK GENERATOR ENGINE
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    
    bfast_list = [Recipe(**r) for r in PRESET_RECIPES["breakfast"]]
    lunch_list = [Recipe(**r) for r in PRESET_RECIPES["lunch"]]
    dinner_list = [Recipe(**r) for r in PRESET_RECIPES["dinner"]]
    
    schedule = []
    recipes_used = {}
    
    for i, day in enumerate(days):
        bfast = bfast_list[i % len(bfast_list)]
        lunch = lunch_list[i % len(lunch_list)]
        dinner = dinner_list[i % len(dinner_list)]
        
        recipes_used[bfast.id] = bfast
        recipes_used[lunch.id] = lunch
        recipes_used[dinner.id] = dinner
        
        schedule.append(DayPlan(
            day=day,
            breakfast_recipe_id=bfast.id,
            lunch_recipe_id=lunch.id,
            dinner_recipe_id=dinner.id
        ))
        
    return WeeklyPlanOutput(
        recipes=list(recipes_used.values()),
        schedule=schedule
    )
