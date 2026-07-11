import React, { useState, useEffect, useMemo, useRef } from "react";

function App() {
  // --- 1. STATE VARIABLES ---
  const [recipes, setRecipes] = useState({
    breakfast: [],
    lunch: [],
    dinner: []
  });
  
  // Weekly plan stores selected recipe IDs for Monday through Sunday
  const [weeklyPlan, setWeeklyPlan] = useState({
    Monday: { breakfast: "", lunch: "", dinner: "" },
    Tuesday: { breakfast: "", lunch: "", dinner: "" },
    Wednesday: { breakfast: "", lunch: "", dinner: "" },
    Thursday: { breakfast: "", lunch: "", dinner: "" },
    Friday: { breakfast: "", lunch: "", dinner: "" },
    Saturday: { breakfast: "", lunch: "", dinner: "" },
    Sunday: { breakfast: "", lunch: "", dinner: "" }
  });

  const [selectedDay, setSelectedDay] = useState("Monday");
  const [weeklyBudgetLimit, setWeeklyBudgetLimit] = useState(2500.00); // Default Weekly Budget in INR
  
  const [servings, setServings] = useState({
    breakfast: 2,
    lunch: 2,
    dinner: 2
  });

  const [checkedIngredients, setCheckedIngredients] = useState([]); // Array of "Category_IngredientName"
  const [activeSubstitutions, setActiveSubstitutions] = useState([]); // Array of "slot_originalIngredientName"
  const [checkedTodoSteps, setCheckedTodoSteps] = useState([]); // Array of "recipeId_stepIndex"
  
  const [theme, setTheme] = useState("dark");
  const [activeView, setActiveView] = useState("dashboard");
  const [backendHealth, setBackendHealth] = useState(null);

  // AI Generation Modal States (Single Recipe)
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiSlot, setAiSlot] = useState("breakfast");
  const [aiPreferences, setAiPreferences] = useState("");
  const [aiBudgetTier, setAiBudgetTier] = useState("mid");
  const [aiGenerating, setAiGenerating] = useState(false);

  // Weekly AI Generation Modal States
  const [showWeeklyAiModal, setShowWeeklyAiModal] = useState(false);
  const [aiWeeklyPreferences, setAiWeeklyPreferences] = useState("");
  const [aiWeeklyGenerating, setAiWeeklyGenerating] = useState(false);

  // Custom Recipe Modal States
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customSlot, setCustomSlot] = useState("breakfast");
  const [customName, setCustomName] = useState("");
  const [customPrep, setCustomPrep] = useState(15);
  const [customCalories, setCustomCalories] = useState(400);
  const [customSteps, setCustomSteps] = useState("");
  const [customIngredients, setCustomIngredients] = useState([{ name: "", amount: "" }]);

  // Timer States
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 mins
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef(null);

  // --- 2. LOAD STATE FROM LOCALSTORAGE & FETCH PRESETS ---
  useEffect(() => {
    // Load local storage states
    const saved = localStorage.getItem("culinary_planner_react_state");
    let loadedState = null;
    if (saved) {
      try {
        loadedState = JSON.parse(saved);
        if (loadedState.weeklyPlan) setWeeklyPlan(loadedState.weeklyPlan);
        if (loadedState.selectedDay) setSelectedDay(loadedState.selectedDay);
        if (loadedState.weeklyBudgetLimit) setWeeklyBudgetLimit(loadedState.weeklyBudgetLimit);
        if (loadedState.servings) setServings(loadedState.servings);
        if (loadedState.checkedIngredients) setCheckedIngredients(loadedState.checkedIngredients);
        if (loadedState.activeSubstitutions) setActiveSubstitutions(loadedState.activeSubstitutions);
        if (loadedState.checkedTodoSteps) setCheckedTodoSteps(loadedState.checkedTodoSteps);
        if (loadedState.theme) {
          setTheme(loadedState.theme);
          document.documentElement.setAttribute("data-theme", loadedState.theme);
        }
        if (loadedState.activeView) setActiveView(loadedState.activeView);
      } catch (e) {
        console.error("Error reading localStorage:", e);
      }
    }

    // Fetch Backend Health & Presets
    fetchPresetsAndHealth(loadedState);
  }, []);

  // Save state when changes occur
  useEffect(() => {
    const stateToSave = {
      weeklyPlan,
      selectedDay,
      weeklyBudgetLimit,
      servings,
      checkedIngredients,
      activeSubstitutions,
      checkedTodoSteps,
      theme,
      activeView
    };
    localStorage.setItem("culinary_planner_react_state", JSON.stringify(stateToSave));
  }, [weeklyPlan, selectedDay, weeklyBudgetLimit, servings, checkedIngredients, activeSubstitutions, checkedTodoSteps, theme, activeView]);

  const fetchPresetsAndHealth = async (loadedState) => {
    try {
      // Fetch Health
      const healthRes = await fetch("http://localhost:8000/api/health").catch(() => null);
      if (healthRes) {
        const healthData = await healthRes.json();
        setBackendHealth(healthData);
      }

      // Fetch Presets
      const res = await fetch("http://localhost:8000/api/recipes/presets");
      if (res.ok) {
        const data = await res.json();
        setRecipes(data);
        
        // Auto-select first preset for every day in the weekly plan if no plan was saved
        if (!loadedState?.weeklyPlan) {
          const defaultPlan = {};
          ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].forEach(day => {
            defaultPlan[day] = {
              breakfast: data.breakfast[0]?.id || "",
              lunch: data.lunch[0]?.id || "",
              dinner: data.dinner[0]?.id || ""
            };
          });
          setWeeklyPlan(defaultPlan);
        }
      }
    } catch (e) {
      console.error("Failed to communicate with Backend. Using fallback client defaults.", e);
      // Hardcoded offline presets fallback (already in INR)
      const offlinePresets = getOfflinePresets();
      setRecipes(offlinePresets);
      if (!loadedState?.weeklyPlan) {
        const defaultPlan = {};
        ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].forEach(day => {
          defaultPlan[day] = {
            breakfast: offlinePresets.breakfast[0]?.id || "",
            lunch: offlinePresets.lunch[0]?.id || "",
            dinner: offlinePresets.dinner[0]?.id || ""
          };
        });
        setWeeklyPlan(defaultPlan);
      }
    }
  };

  const getOfflinePresets = () => {
    // Standard offline presets with INR-converted values
    return {
      breakfast: [
        {
          id: "fluffy_pancakes",
          name: "Classic Fluffy Pancakes",
          type: "breakfast",
          costPerServing: 120.00,
          prepTime: 20,
          calories: 350,
          ingredients: [
            { name: "All-Purpose Flour", amount: 1.5, unit: "cups", category: "Pantry", cost: 24.00 },
            { name: "Baking Powder", amount: 3.5, unit: "tsp", category: "Pantry", cost: 8.00 },
            { name: "Salt", amount: 1, unit: "tsp", category: "Pantry", cost: 4.00 },
            { name: "White Sugar", amount: 1, unit: "tbsp", category: "Pantry", cost: 4.00 },
            { 
              name: "Milk", amount: 1.25, unit: "cups", category: "Dairy", cost: 32.00,
              substitution: { name: "Almond Milk", cost: 48.00, category: "Pantry", notes: "Plant-based alternative, slightly nuttier." }
            },
            { 
              name: "Egg", amount: 1, unit: "pcs", category: "Dairy", cost: 20.00,
              substitution: { name: "Applesauce", amount: 0.25, unit: "cup", cost: 12.00, notes: "Vegan binder; makes pancakes moist." }
            },
            { name: "Butter", amount: 3, unit: "tbsp", category: "Dairy", cost: 28.00 }
          ],
          steps: [
            "Sift flour, baking powder, salt, and sugar in a large bowl.",
            "Make a well, pour in milk, egg, and melted butter; mix.",
            "Cook on a lightly oiled griddle/frying pan over medium heat.",
            "Flip when bubbles pop, brown on both sides."
          ]
        },
        {
          id: "avocado_toast",
          name: "Avocado Toast with Poached Egg",
          type: "breakfast",
          costPerServing: 280.00,
          prepTime: 12,
          calories: 420,
          ingredients: [
            { name: "Artisanal Bread", "amount": 2, "unit": "slices", "category": "Pantry", "cost": 64.00 },
            { 
              name: "Ripe Avocado", "amount": 1, "unit": "pcs", "category": "Produce", "cost": 120.00,
              substitution: { name: "Hummus", cost: 48.00, category: "Pantry", notes: "Savory high-protein spread option, saves ₹72!" }
            },
            { name: "Eggs", "amount": 2, "unit": "pcs", "category": "Dairy", "cost": 40.00 },
            { name: "Cherry Tomatoes", "amount": 0.5, "unit": "cup", "category": "Produce", "cost": 40.00 }
          ],
          steps: [
            "Toast bread slices to your desired level of crispness.",
            "In a small bowl, mash the avocado with a pinch of salt, pepper, and olive oil.",
            "Poach the eggs in simmering water for 3-4 minutes until whites are set.",
            "Spread mashed avocado over toast, top with tomatoes and poached eggs."
          ]
        }
      ],
      lunch: [
        {
          id: "grilled_cheese_soup",
          name: "Gourmet Grilled Cheese & Tomato Soup",
          type: "lunch",
          costPerServing: 220.00,
          prepTime: 25,
          calories: 590,
          ingredients: [
            { name: "Sourdough Bread", amount: 2, unit: "slices", category: "Pantry", cost: 48.00 },
            { name: "Cheddar Cheese", amount: 3, unit: "slices", category: "Dairy", cost: 72.00 },
            { name: "Butter", amount: 1.5, unit: "tbsp", category: "Dairy", cost: 16.00 },
            { name: "Canned Crushed Tomatoes", amount: 1, unit: "can", category: "Pantry", cost: 60.00 },
            { 
              name: "Heavy Cream", amount: 0.25, unit: "cup", category: "Dairy", cost: 16.00,
              substitution: { name: "Coconut Milk", cost: 20.00, category: "Pantry", notes: "Subtle sweet undertone." }
            }
          ],
          steps: [
            "Sauté minced garlic, pour in tomatoes, and simmer 10 mins.",
            "Blend the soup until smooth, stir in cream, and simmer.",
            "Butter bread, add cheese, and grill until golden brown."
          ]
        }
      ],
      dinner: [
        {
          id: "aglio_olio",
          name: "Spaghetti Aglio e Olio",
          type: "dinner",
          costPerServing: 144.00,
          prepTime: 15,
          calories: 510,
          ingredients: [
            { name: "Spaghetti Pasta", amount: 4, unit: "oz", category: "Pantry", cost: 32.00 },
            { name: "Garlic", amount: 4, unit: "cloves", category: "Produce", cost: 16.00 },
            { name: "Extra Virgin Olive Oil", amount: 3, unit: "tbsp", category: "Pantry", cost: 48.00 },
            { 
              name: "Parmesan Cheese", amount: 2, unit: "tbsp", category: "Dairy", cost: 32.00,
              substitution: { name: "Nutritional Yeast", cost: 16.00, category: "Pantry", notes: "Cheesy plant-based seasoning, saves ₹16." }
            }
          ],
          steps: [
            "Cook spaghetti according to instructions until al dente.",
            "Sauté sliced garlic and red pepper flakes in olive oil.",
            "Toss pasta and fresh parsley in the garlic oil with pasta water."
          ]
        }
      ]
    };
  };

  // --- 3. ACTIVE RECIPES RESOLVERS FOR SELECTED DAY ---
  const selectedMeals = useMemo(() => {
    return weeklyPlan[selectedDay] || { breakfast: "", lunch: "", dinner: "" };
  }, [weeklyPlan, selectedDay]);

  const activeBreakfast = useMemo(() => recipes.breakfast.find(r => r.id === selectedMeals.breakfast) || null, [recipes, selectedMeals.breakfast]);
  const activeLunch = useMemo(() => recipes.lunch.find(r => r.id === selectedMeals.lunch) || null, [recipes, selectedMeals.lunch]);
  const activeDinner = useMemo(() => recipes.dinner.find(r => r.id === selectedMeals.dinner) || null, [recipes, selectedMeals.dinner]);

  const activeRecipes = useMemo(() => ({
    breakfast: activeBreakfast,
    lunch: activeLunch,
    dinner: activeDinner
  }), [activeBreakfast, activeLunch, activeDinner]);

  // --- 4. DATA COMPILATION & CALCULATIONS (WEEKLY SCOPE) ---
  
  // Compiles list of active ingredients based on the entire week's schedule
  const compiledIngredients = useMemo(() => {
    const list = [];
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    
    days.forEach(day => {
      const dayMeals = weeklyPlan[day] || { breakfast: "", lunch: "", dinner: "" };
      ["breakfast", "lunch", "dinner"].forEach(slot => {
        const recipeId = dayMeals[slot];
        if (!recipeId) return;
        
        const recipe = recipes[slot]?.find(r => r.id === recipeId);
        if (!recipe) return;
        
        const count = servings[slot] || 2;

        recipe.ingredients.forEach(ing => {
          const subKey = `${slot}_${ing.name}`;
          const isSubbed = activeSubstitutions.includes(subKey) && ing.substitution;

          const ingName = isSubbed ? ing.substitution.name : ing.name;
          const ingCost = isSubbed ? ing.substitution.cost : ing.cost;
          const ingUnit = isSubbed ? (ing.substitution.unit || ing.unit) : ing.unit;
          const ingAmount = isSubbed ? (ing.substitution.amount || ing.amount) : ing.amount;
          const category = isSubbed ? (ing.substitution.category || ing.category) : ing.category;

          list.push({
            day,
            slot,
            originalName: ing.name,
            name: ingName,
            category,
            amount: ingAmount * count,
            unit: ingUnit,
            cost: ingCost * count,
            isSubstituted: !!isSubbed,
            subNotes: isSubbed ? ing.substitution.notes : null
          });
        });
      });
    });
    return list;
  }, [weeklyPlan, recipes, servings, activeSubstitutions]);

  // Aggregated grocery list for the entire week
  const groupedGroceryList = useMemo(() => {
    const aggregated = {};
    compiledIngredients.forEach(ing => {
      const key = `${ing.category}_${ing.name}`;
      if (!aggregated[key]) {
        aggregated[key] = {
          key: key,
          name: ing.name,
          category: ing.category,
          amount: 0,
          unit: ing.unit,
          cost: 0,
          slots: new Set()
        };
      }
      aggregated[key].amount += ing.amount;
      aggregated[key].cost += ing.cost;
      aggregated[key].slots.add(`${ing.day.substring(0, 3)}: ${ing.slot}`);
    });

    return Object.values(aggregated).map(item => ({
      ...item,
      slots: Array.from(item.slots)
    }));
  }, [compiledIngredients]);

  // Cost metrics (Weekly)
  const totalSpent = useMemo(() => compiledIngredients.reduce((sum, item) => sum + item.cost, 0), [compiledIngredients]);

  const ownedDeduction = useMemo(() => {
    return groupedGroceryList.reduce((sum, item) => {
      if (checkedIngredients.includes(item.key)) {
        return sum + item.cost;
      }
      return sum;
    }, 0);
  }, [groupedGroceryList, checkedIngredients]);

  const shoppingTotal = useMemo(() => Math.max(0, totalSpent - ownedDeduction), [totalSpent, ownedDeduction]);

  const baseUnsubbedCost = useMemo(() => {
    let cost = 0;
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    days.forEach(day => {
      const dayMeals = weeklyPlan[day] || { breakfast: "", lunch: "", dinner: "" };
      ["breakfast", "lunch", "dinner"].forEach(slot => {
        const recipeId = dayMeals[slot];
        if (!recipeId) return;
        
        const recipe = recipes[slot]?.find(r => r.id === recipeId);
        if (!recipe) return;
        
        const count = servings[slot] || 2;
        recipe.ingredients.forEach(ing => {
          cost += ing.cost * count;
        });
      });
    });
    return cost;
  }, [weeklyPlan, recipes, servings]);

  const activeSavings = useMemo(() => Math.max(0, baseUnsubbedCost - totalSpent), [baseUnsubbedCost, totalSpent]);

  // Total weekly prep time
  const activePrepTime = useMemo(() => {
    let time = 0;
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    days.forEach(day => {
      const dayMeals = weeklyPlan[day] || { breakfast: "", lunch: "", dinner: "" };
      ["breakfast", "lunch", "dinner"].forEach(slot => {
        const recipeId = dayMeals[slot];
        if (!recipeId) return;
        const recipe = recipes[slot]?.find(r => r.id === recipeId);
        if (recipe) time += recipe.prepTime;
      });
    });
    return time;
  }, [weeklyPlan, recipes]);

  // Tasks counts for the active selected day
  const tasksMetrics = useMemo(() => {
    let total = 0;
    let completed = 0;
    ["breakfast", "lunch", "dinner"].forEach(slot => {
      const recipe = activeRecipes[slot];
      if (recipe) {
        total += recipe.steps.length;
        recipe.steps.forEach((step, idx) => {
          if (checkedTodoSteps.includes(`${recipe.id}_${idx}`)) {
            completed++;
          }
        });
      }
    });
    return {
      total,
      completed,
      pending: total - completed,
      pct: total > 0 ? (completed / total) * 100 : 0
    };
  }, [activeRecipes, checkedTodoSteps]);

  // Find the single highest-value substitution not currently in use across the selected week
  const recommendedSavingTip = useMemo(() => {
    const suggestions = [];
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    
    days.forEach(day => {
      const dayMeals = weeklyPlan[day] || { breakfast: "", lunch: "", dinner: "" };
      ["breakfast", "lunch", "dinner"].forEach(slot => {
        const recipeId = dayMeals[slot];
        if (!recipeId) return;
        const r = recipes[slot]?.find(item => item.id === recipeId);
        if (!r) return;
        
        r.ingredients.forEach(ing => {
          const subKey = `${slot}_${ing.name}`;
          if (ing.substitution && !activeSubstitutions.includes(subKey)) {
            const originalCost = ing.cost * servings[slot];
            const subCost = ing.substitution.cost * servings[slot];
            const diff = originalCost - subCost;
            if (diff > 0) {
              suggestions.push({
                slot,
                ingName: ing.name,
                subName: ing.substitution.name,
                savings: diff,
                day
              });
            }
          }
        });
      });
    });
    if (suggestions.length === 0) return null;
    return suggestions.sort((a, b) => b.savings - a.savings)[0];
  }, [weeklyPlan, recipes, activeSubstitutions, servings]);

  // --- 5. EVENT HANDLERS ---
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
  };

  const handleRecipeChange = (slot, recipeId) => {
    setWeeklyPlan(prev => ({
      ...prev,
      [selectedDay]: {
        ...prev[selectedDay],
        [slot]: recipeId
      }
    }));
    // Reset checked steps for that slot since recipe changed
    setCheckedTodoSteps([]);
  };

  const handleServingsChange = (slot, change) => {
    setServings(prev => {
      const current = prev[slot] || 2;
      const next = Math.max(1, current + change);
      return { ...prev, [slot]: next };
    });
  };

  const handleIngredientCheck = (key) => {
    setCheckedIngredients(prev => {
      if (prev.includes(key)) {
        return prev.filter(k => k !== key);
      } else {
        return [...prev, key];
      }
    });
  };

  const handleSubstitutionToggle = (subKey) => {
    setActiveSubstitutions(prev => {
      if (prev.includes(subKey)) {
        return prev.filter(k => k !== subKey);
      } else {
        return [...prev, subKey];
      }
    });
  };

  const handleTodoStepToggle = (stepKey) => {
    setCheckedTodoSteps(prev => {
      if (prev.includes(stepKey)) {
        return prev.filter(k => k !== stepKey);
      } else {
        return [...prev, stepKey];
      }
    });
  };

  // Timer controls
  const handleStartTimer = () => {
    if (timerRunning) {
      clearInterval(timerRef.current);
      setTimerRunning(false);
    } else {
      setTimerRunning(true);
      timerRef.current = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setTimerRunning(false);
            alert("⏰ Timer is up! Check your meal!");
            return 300;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const handleResetTimer = () => {
    clearInterval(timerRef.current);
    setTimerRunning(false);
    setTimerSeconds(300);
  };

  const formatTimerTime = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // Copy Grocery List (Weekly)
  const handleCopyGroceryList = () => {
    if (groupedGroceryList.length === 0) return;
    
    let text = `🛒 MY WEEKLY GROCERY LIST - ${new Date().toLocaleDateString()}\n`;
    text += `==========================================\n\n`;
    
    const categories = {};
    groupedGroceryList.forEach(item => {
      if (!categories[item.category]) categories[item.category] = [];
      categories[item.category].push(item);
    });

    Object.keys(categories).sort().forEach(cat => {
      text += `📂 ${cat.toUpperCase()}\n`;
      categories[cat].forEach(item => {
        const owned = checkedIngredients.includes(item.key) ? "[x] " : "[ ] ";
        text += `  ${owned}${item.name} (${item.amount.toFixed(1)} ${item.unit}) - ₹${item.cost.toFixed(2)}\n`;
      });
      text += `\n`;
    });

    text += `==========================================\n`;
    text += `Total Ingredients Value: ₹${totalSpent.toFixed(2)}\n`;
    text += `Est. Out-of-Pocket Cost: ₹${shoppingTotal.toFixed(2)}\n`;

    navigator.clipboard.writeText(text).then(() => {
      alert("Weekly grocery list copied to clipboard!");
    }).catch(err => {
      alert("Failed to copy list: " + err);
    });
  };

  // Save custom recipe
  const handleSaveCustomRecipe = () => {
    if (!customName.trim()) {
      alert("Please enter a recipe title.");
      return;
    }
    
    const steps = customSteps.split("\n").map(s => s.trim()).filter(s => s.length > 0);
    if (steps.length === 0) {
      alert("Please enter at least one cooking instruction step.");
      return;
    }

    const validIngredients = customIngredients.filter(ing => ing.name.trim() && !isNaN(parseFloat(ing.amount)));
    if (validIngredients.length === 0) {
      alert("Please enter at least one valid ingredient with name and quantity.");
      return;
    }

    // Map ingredients with estimate costs in INR and categories
    const mappedIngredients = validIngredients.map(ing => {
      const name = ing.name.trim();
      const amount = parseFloat(ing.amount);
      const unit = ing.unit || "pcs";
      const cost = amount * 30.00; // Estimated cost multiplier in INR

      // Category guesser
      let category = "Pantry";
      const nameLower = name.toLowerCase();
      if (nameLower.includes("chicken") || nameLower.includes("beef") || nameLower.includes("steak") || nameLower.includes("salmon") || nameLower.includes("meat")) {
        category = "Meat/Seafood";
      } else if (nameLower.includes("cheese") || nameLower.includes("milk") || nameLower.includes("butter") || nameLower.includes("egg")) {
        category = "Dairy";
      } else if (nameLower.includes("garlic") || nameLower.includes("onion") || nameLower.includes("tomato") || nameLower.includes("pepper") || nameLower.includes("lemon") || nameLower.includes("avocado") || nameLower.includes("broccoli")) {
        category = "Produce";
      }

      return {
        name,
        amount,
        unit,
        category,
        cost
      };
    });

    const newId = `custom_${Date.now()}`;
    const newRecipe = {
      id: newId,
      name: customName,
      type: customSlot,
      costPerServing: mappedIngredients.reduce((s, i) => s + i.cost, 0),
      prepTime: parseInt(customPrep) || 15,
      calories: parseInt(customCalories) || 400,
      ingredients: mappedIngredients,
      steps: steps
    };

    // Save state
    setRecipes(prev => ({
      ...prev,
      [customSlot]: [...prev[customSlot], newRecipe]
    }));

    setWeeklyPlan(prev => ({
      ...prev,
      [selectedDay]: {
        ...prev[selectedDay],
        [customSlot]: newId
      }
    }));

    // Reset fields & Close modal
    setCustomName("");
    setCustomPrep(15);
    setCustomCalories(400);
    setCustomSteps("");
    setCustomIngredients([{ name: "", amount: "" }]);
    setShowCustomModal(false);
  };

  const handleAddCustomIngredientLine = () => {
    setCustomIngredients(prev => [...prev, { name: "", amount: "", unit: "pcs" }]);
  };

  const handleRemoveCustomIngredientLine = (idx) => {
    setCustomIngredients(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCustomIngredientChange = (idx, field, value) => {
    setCustomIngredients(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  // AI Recipe Generation Submit (Single Recipe for Active Day & Slot)
  const handleAiGeneration = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch("http://localhost:8000/api/recipes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal_type: aiSlot,
          preferences: aiPreferences,
          budget_tier: aiBudgetTier
        })
      });

      if (res.ok) {
        const generatedRecipe = await res.json();
        
        // Append to recipe list
        setRecipes(prev => ({
          ...prev,
          [aiSlot]: [...prev[aiSlot].filter(r => r.id !== generatedRecipe.id), generatedRecipe]
        }));
        
        // Set as selected recipe for active day
        setWeeklyPlan(prev => ({
          ...prev,
          [selectedDay]: {
            ...prev[selectedDay],
            [aiSlot]: generatedRecipe.id
          }
        }));
        
        // Clean steps
        setCheckedTodoSteps([]);
        
        setShowAiModal(false);
        setAiPreferences("");
      } else {
        alert("Server failed to generate recipe. Please try again.");
      }
    } catch (e) {
      alert("Error contacting the generation agent. Ensure the backend is running.");
      console.error(e);
    } finally {
      setAiGenerating(false);
    }
  };

  // AI Weekly Planner Generation Submit
  const handleWeeklyAiGeneration = async () => {
    setAiWeeklyGenerating(true);
    try {
      const res = await fetch("http://localhost:8000/api/recipes/weekly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekly_budget: weeklyBudgetLimit,
          preferences: aiWeeklyPreferences
        })
      });

      if (res.ok) {
        const generatedPlan = await res.json();
        
        // Merge generated recipes into recipes pool
        const newBfasts = generatedPlan.recipes.filter(r => r.type === "breakfast");
        const newLunches = generatedPlan.recipes.filter(r => r.type === "lunch");
        const newDinners = generatedPlan.recipes.filter(r => r.type === "dinner");
        
        setRecipes(prev => ({
          breakfast: [...prev.breakfast.filter(r => !newBfasts.some(n => n.id === r.id)), ...newBfasts],
          lunch: [...prev.lunch.filter(r => !newLunches.some(n => n.id === r.id)), ...newLunches],
          dinner: [...prev.dinner.filter(r => !newDinners.some(n => n.id === r.id)), ...newDinners]
        }));
        
        // Update weeklyPlan schedule
        const newWeeklyPlan = {};
        generatedPlan.schedule.forEach(dayPlan => {
          newWeeklyPlan[dayPlan.day] = {
            breakfast: dayPlan.breakfast_recipe_id,
            lunch: dayPlan.lunch_recipe_id,
            dinner: dayPlan.dinner_recipe_id
          };
        });
        setWeeklyPlan(newWeeklyPlan);
        
        // Clear all checked steps
        setCheckedTodoSteps([]);
        
        setShowWeeklyAiModal(false);
        setAiWeeklyPreferences("");
        
        // Calculate generated total cost
        const generatedCost = generatedPlan.recipes.reduce((sum, r) => {
          const occurrences = generatedPlan.schedule.filter(s => 
            s.breakfast_recipe_id === r.id || 
            s.lunch_recipe_id === r.id || 
            s.dinner_recipe_id === r.id
          ).length;
          return sum + (r.costPerServing * 2 * occurrences);
        }, 0);
        
        alert(`🎉 Weekly Plan Generated Successfully!\nTotal Week Cost: ₹${generatedCost.toFixed(2)} (fits budget ₹${weeklyBudgetLimit})`);
      } else {
        alert("Server failed to generate weekly plan. Falling back to offline generator.");
        runClientSideWeeklyFallback();
      }
    } catch (e) {
      console.error(e);
      alert("Error contacting the generation agent. Using offline local generator.");
      runClientSideWeeklyFallback();
    } finally {
      setAiWeeklyGenerating(false);
    }
  };

  const runClientSideWeeklyFallback = () => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const bfasts = recipes.breakfast;
    const lunches = recipes.lunch;
    const dinners = recipes.dinner;
    
    if (bfasts.length === 0 || lunches.length === 0 || dinners.length === 0) {
      alert("No recipes available to build a fallback weekly plan.");
      return;
    }
    
    const newWeeklyPlan = {};
    days.forEach((day, idx) => {
      newWeeklyPlan[day] = {
        breakfast: bfasts[idx % bfasts.length].id,
        lunch: lunches[idx % lunches.length].id,
        dinner: dinners[idx % dinners.length].id
      };
    });
    
    setWeeklyPlan(newWeeklyPlan);
    setShowWeeklyAiModal(false);
    alert(`Offline Fallback: Weekly plan successfully generated using available preset recipes! Adjust them day-by-day in the planner.`);
  };

  // --- 6. RENDER LOGIC ---

  // concentric ring dash offset calculator
  const ringDashoffset = useMemo(() => {
    const maxOffset = 440;
    const pct = Math.min(1, totalSpent / weeklyBudgetLimit);
    return maxOffset - (pct * maxOffset);
  }, [totalSpent, weeklyBudgetLimit]);

  const ringColor = useMemo(() => {
    if (totalSpent > weeklyBudgetLimit) return "var(--color-danger)";
    if (totalSpent > weeklyBudgetLimit * 0.8) return "var(--color-warning)";
    return "var(--color-primary)";
  }, [totalSpent, weeklyBudgetLimit]);

  return (
    <div className="app-container">
      
      {/* 🧭 Left Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-logo">C</div>
          <span className="brand-name">CulinaryPlanner</span>
        </div>
        
        <ul className="nav-menu">
          <li className={`nav-item ${activeView === "dashboard" ? "active" : ""}`}>
            <button onClick={() => setActiveView("dashboard")}>
              <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
              <span>Dashboard</span>
            </button>
          </li>
          <li className={`nav-item ${activeView === "planner" ? "active" : ""}`}>
            <button onClick={() => setActiveView("planner")}>
              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              <span>Meal Planner</span>
            </button>
          </li>
          <li className={`nav-item ${activeView === "todo" ? "active" : ""}`}>
            <button onClick={() => setActiveView("todo")}>
              <svg viewBox="0 0 24 24"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
              <span>Cooking To-Do</span>
            </button>
          </li>
          <li className={`nav-item ${activeView === "grocery" ? "active" : ""}`}>
            <button onClick={() => setActiveView("grocery")}>
              <svg viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              <span>Budget & Grocery</span>
            </button>
          </li>
        </ul>
        
        <div className="theme-toggle-container">
          <button className="theme-btn" onClick={toggleTheme} aria-label="Toggle Theme">
            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
          </button>
        </div>
      </aside>
      
      {/* 🖼️ Main Panel */}
      <main className="main-panel">
        
        {/* 🏷️ Header Control Bar */}
        <header className="main-header">
          <div className="header-title-section">
            <h1>Kitchen Command Center</h1>
            <p>Track your preparation, ingredients, and weekly budget in real time.</p>
          </div>
          
          <div className="header-widgets">
            <div className={`budget-status-widget ${totalSpent > weeklyBudgetLimit ? "danger" : totalSpent > weeklyBudgetLimit * 0.8 ? "warning" : ""}`}>
              <div className="indicator"></div>
              <span className="widget-text">Spent: ₹{totalSpent.toFixed(2)} / ₹{weeklyBudgetLimit.toFixed(2)}</span>
            </div>
            {backendHealth && (
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", gap: "0.25rem", alignItems: "center" }}>
                🟢 Pydantic AI: {backendHealth.agent_backend}
              </span>
            )}
          </div>
        </header>
        
        {/* 🧱 Views container */}
        <div className="content-body">
          
          {/* 📊 1. DASHBOARD VIEW */}
          {activeView === "dashboard" && (
            <div className="view-section">
              <div className="dashboard-grid">
                <div className="stat-card">
                  <div className="stat-icon">
                    {/* INR (Rupee) Icon */}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 3h12" />
                      <path d="M6 8h12" />
                      <path d="m6 13 8.5 8" />
                      <path d="M6 13h3" />
                      <path d="M9 13c6.667 0 6.667-10 0-10" />
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Weekly Cost</span>
                    <span className="stat-value">₹{totalSpent.toFixed(0)}</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Prep Time (Week)</span>
                    <span className="stat-value">{activePrepTime}m</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Weekly Ingredients</span>
                    <span className="stat-value">{groupedGroceryList.length}</span>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-label">Pending Steps ({selectedDay.substring(0, 3)})</span>
                    <span className="stat-value">{tasksMetrics.pending}</span>
                  </div>
                </div>
              </div>
              
              <div className="dashboard-main-row">
                {/* Menu list */}
                <div className="dashboard-panel">
                  <div className="panel-header" style={{ flexWrap: "wrap", gap: "1rem" }}>
                    <h2>Menu for {selectedDay}</h2>
                    <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
                      <select 
                        className="budget-tier-select" 
                        value={selectedDay} 
                        onChange={(e) => setSelectedDay(e.target.value)}
                        style={{ padding: "0.25rem 0.5rem", fontSize: "0.85rem" }}
                      >
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      <button className="panel-action-btn" onClick={() => setActiveView("planner")} style={{ marginLeft: "0.5rem" }}>
                        Edit Planner
                      </button>
                    </div>
                  </div>
                  
                  <div className="todays-meals-overview">
                    {["breakfast", "lunch", "dinner"].map(slot => {
                      const recipe = activeRecipes[slot];
                      if (!recipe) return null;
                      const count = servings[slot] || 2;
                      const cost = recipe.ingredients.reduce((sum, i) => {
                        const subKey = `${slot}_${i.name}`;
                        const isSubbed = activeSubstitutions.includes(subKey) && i.substitution;
                        return sum + (isSubbed ? i.substitution.cost : i.cost) * count;
                      }, 0);
                      
                      return (
                        <div key={slot} className="meal-row-item">
                          <span className="meal-row-tag">{slot}</span>
                          <span className="meal-row-title">{recipe.name}</span>
                          <div className="meal-row-metrics">
                            <div className="meal-row-metric">
                              <svg viewBox="0 0 24 24" width="16" height="16"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4-4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                              <span>{count} servings</span>
                            </div>
                            <div className="meal-row-metric">
                              <svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                              <span>{recipe.prepTime} mins</span>
                            </div>
                          </div>
                          <span className="meal-row-cost">₹{cost.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>

                  {recommendedSavingTip && (
                    <div className="savings-tips-container">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                      <div className="savings-tips-text">
                        <strong>Smart Substitution Recommendation</strong>
                        Substitute <strong>{recommendedSavingTip.ingName}</strong> with <strong>{recommendedSavingTip.subName}</strong> on {recommendedSavingTip.day} to save <strong>₹{recommendedSavingTip.savings.toFixed(2)}</strong>! Turn it on in the Budget & Grocery tab.
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Budget gauge */}
                <div className="dashboard-panel">
                  <div className="panel-header">
                    <h2>Weekly Budget Gauge</h2>
                  </div>
                  
                  <div className="budget-visual-gauge">
                    <div className="gauge-circle-container">
                      <svg className="gauge-circle">
                        <circle className="gauge-circle-bg" cx="80" cy="80" r="70"></circle>
                        <circle 
                          className="gauge-circle-fill" 
                          cx="80" cy="80" r="70"
                          style={{
                            strokeDashoffset: ringDashoffset,
                            stroke: ringColor
                          }}
                        ></circle>
                      </svg>
                      <div className="gauge-text">
                        <div className="amount">₹{totalSpent.toFixed(0)}</div>
                        <div className="label">limit ₹{weeklyBudgetLimit.toFixed(0)}</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="budget-stats-breakdown">
                    <div className="summary-cost-row">
                      <span style={{ color: "var(--text-secondary)" }}>Total Ingredients Value</span>
                      <span style={{ fontWeight: 600 }}>₹{totalSpent.toFixed(2)}</span>
                    </div>
                    <div className="summary-cost-row">
                      <span style={{ color: "var(--text-secondary)" }}>In-Pantry Deductions</span>
                      <span style={{ fontWeight: 600, color: "var(--color-success)" }}>- ₹{ownedDeduction.toFixed(2)}</span>
                    </div>
                    <div className="summary-cost-row">
                      <span style={{ color: "var(--text-secondary)", fontWeight: "bold" }}>Est. Out-of-Pocket</span>
                      <span style={{ fontWeight: "bold", color: "var(--color-primary)" }}>₹{shoppingTotal.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="budget-limit-editor">
                    <label htmlFor="budget-limit-input">Adjust Weekly Budget:</label>
                    <div className="budget-input-wrapper">
                      <span>₹</span>
                      <input 
                        type="number" 
                        id="budget-limit-input" 
                        value={weeklyBudgetLimit} 
                        onChange={(e) => setWeeklyBudgetLimit(Math.max(0, parseFloat(e.target.value) || 0))}
                        min="0" 
                        step="50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 📅 2. MEAL PLANNER VIEW */}
          {activeView === "planner" && (
            <div className="view-section">
              {/* Day selection tabs and Weekly Generation Button */}
              <div className="day-selector-container">
                <div className="day-tabs">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(day => (
                    <button 
                      key={day} 
                      className={`day-tab-btn ${selectedDay === day ? "active" : ""}`}
                      onClick={() => setSelectedDay(day)}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                <div className="weekly-actions">
                  <button 
                    className="btn-weekly-ai"
                    onClick={() => setShowWeeklyAiModal(true)}
                  >
                    🤖 Generate Weekly Plan with AI
                  </button>
                </div>
              </div>

              <div className="planner-slots">
                {["breakfast", "lunch", "dinner"].map(slot => {
                  const recipe = activeRecipes[slot];
                  const list = recipes[slot] || [];
                  const count = servings[slot] || 2;
                  
                  return (
                    <div key={slot} className="meal-slot-card">
                      <div className="meal-slot-header">
                        <span className="meal-slot-badge">{slot}</span>
                        <div className="servings-controller">
                          <button className="servings-btn" onClick={() => handleServingsChange(slot, -1)}>-</button>
                          <span className="servings-count">{count}</span>
                          <button className="servings-btn" onClick={() => handleServingsChange(slot, 1)}>+</button>
                        </div>
                      </div>
                      
                      <div className="meal-slot-content">
                        <div className="recipe-selector-wrapper">
                          <label>Choose Recipe for {selectedDay}</label>
                          <select 
                            className="recipe-select" 
                            value={selectedMeals[slot] || ""} 
                            onChange={(e) => handleRecipeChange(slot, e.target.value)}
                          >
                            <option value="">-- Select Recipe --</option>
                            {list.map(r => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        {recipe && (
                          <div className="selected-recipe-detail">
                            <div className="recipe-quick-metrics">
                              <div className="recipe-metric-item">
                                <span className="recipe-metric-label">Prep</span>
                                <span className="recipe-metric-value">{recipe.prepTime}m</span>
                              </div>
                              <div className="recipe-metric-item">
                                <span className="recipe-metric-label">Calories</span>
                                <span className="recipe-metric-value">{recipe.calories * count}kcal</span>
                              </div>
                              <div className="recipe-metric-item">
                                <span className="recipe-metric-label">Cost</span>
                                <span className="recipe-metric-value" style={{ color: "var(--color-primary)", fontWeight: 700 }}>
                                  ₹{(recipe.ingredients.reduce((s, i) => {
                                    const subKey = `${slot}_${i.name}`;
                                    const isSubbed = activeSubstitutions.includes(subKey) && i.substitution;
                                    return s + (isSubbed ? i.substitution.cost : i.cost);
                                  }, 0) * count).toFixed(2)}
                                </span>
                              </div>
                            </div>
                            
                            <div className="ingredients-preview-list-header">
                              <span>Ingredients Preview</span>
                              <span>Qty</span>
                            </div>
                            
                            <div className="ingredients-preview-scroll">
                              {recipe.ingredients.map((ing, i) => {
                                const subKey = `${slot}_${ing.name}`;
                                const isSubbed = activeSubstitutions.includes(subKey) && ing.substitution;
                                return (
                                  <div key={i} className="ingredient-preview-item">
                                    <span className="ingredient-preview-name">
                                      {isSubbed ? ing.substitution.name : ing.name} 
                                      {isSubbed && <span className="ingredient-preview-sub">(Subbed)</span>}
                                    </span>
                                    <span className="ingredient-preview-amount">
                                      {((isSubbed ? ing.substitution.amount || ing.amount : ing.amount) * count).toFixed(1)} {isSubbed ? ing.substitution.unit || ing.unit : ing.unit}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        
                        <div className="planner-slot-actions">
                          <button 
                            className="ai-generate-trigger-btn"
                            onClick={() => {
                              setAiSlot(slot);
                              setShowAiModal(true);
                            }}
                          >
                            🤖 Generate with Pydantic AI
                          </button>
                          
                          <button 
                            className="custom-recipe-trigger-btn"
                            onClick={() => {
                              setCustomSlot(slot);
                              setShowCustomModal(true);
                            }}
                          >
                            + Add Custom Recipe
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 🍳 3. COOKING TO-DO VIEW */}
          {activeView === "todo" && (
            <div className="view-section">
              {/* Day selection tabs */}
              <div className="day-selector-container" style={{ justifyContent: "flex-start", gap: "1.5rem" }}>
                <span style={{ fontWeight: 600, color: "var(--text-secondary)" }}>Day to Cook:</span>
                <div className="day-tabs">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(day => (
                    <button 
                      key={day} 
                      className={`day-tab-btn ${selectedDay === day ? "active" : ""}`}
                      onClick={() => setSelectedDay(day)}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cooking-todo-layout">
                <div className="steps-timeline-card">
                  <div className="cooking-progress-banner">
                    <div className="cooking-progress-text">
                      <h4>{Math.round(tasksMetrics.pct)}% Completed</h4>
                      <p>{tasksMetrics.completed} of {tasksMetrics.total} tasks done for {selectedDay}</p>
                    </div>
                    <div className="cooking-progress-bar-container">
                      <div className="cooking-progress-bar-fill" style={{ width: `${tasksMetrics.pct}%` }}></div>
                    </div>
                  </div>
                  
                  <div className="todo-list-wrapper">
                    {["breakfast", "lunch", "dinner"].map(slot => {
                      const recipe = activeRecipes[slot];
                      if (!recipe) return null;
                      
                      return (
                        <div key={slot} className="todo-meal-section">
                          <h3 className="todo-meal-header-title">{slot.toUpperCase()}: {recipe.name}</h3>
                          {recipe.steps.map((step, idx) => {
                            const stepKey = `${recipe.id}_${idx}`;
                            const isChecked = checkedTodoSteps.includes(stepKey);
                            
                            return (
                              <div 
                                key={idx} 
                                className={`todo-item ${isChecked ? "checked" : ""}`}
                                onClick={() => handleTodoStepToggle(stepKey)}
                              >
                                <div className="todo-checkbox">
                                  {isChecked && (
                                    <svg viewBox="0 0 24 24" width="12" height="12" stroke="white" strokeWidth="3" fill="none">
                                      <polyline points="20 6 9 17 4 12"></polyline>
                                    </svg>
                                  )}
                                </div>
                                <div className="todo-text-content">
                                  <strong>Step {idx + 1}:</strong> {step}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                    {tasksMetrics.total === 0 && (
                      <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>
                        No meals selected for {selectedDay}. Go to Meal Planner to select recipes.
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Sidebar controls */}
                <div className="cooking-helpers-column">
                  <div className="timer-card">
                    <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", fontWeight: 600 }}>Kitchen Timer</h3>
                    <div className="timer-display">{formatTimerTime(timerSeconds)}</div>
                    <div className="timer-controls">
                      <button className={`btn ${timerRunning ? "btn-secondary" : "btn-primary"}`} onClick={handleStartTimer}>
                        {timerRunning ? "Pause Timer" : "Start Timer"}
                      </button>
                      <button className="btn btn-secondary" onClick={handleResetTimer}>Reset</button>
                    </div>
                  </div>
                  
                  <div className="chef-tips-card">
                    <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", fontWeight: 600 }}>Prep & Cook Hacks</h3>
                    <ul className="chef-tips-list">
                      <li><strong>Mise en Place:</strong> Chop all vegetables and measure sauces before turning on the heat. Saves time and stress!</li>
                      <li><strong>Freeze Leftover Herb Oil:</strong> Sautéed too much garlic oil? Freeze in ice-cube trays for quick bases.</li>
                      <li><strong>Searing Meat:</strong> Make sure the pan is smoking hot before adding ribeye or salmon. Ensures a perfect crust!</li>
                      <li><strong>Keep it Clean:</strong> Wash mixing bowls and boards during simmer/bake intervals.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 🛒 4. BUDGET & GROCERY VIEW */}
          {activeView === "grocery" && (
            <div className="view-section">
              
              {/* Substitutions */}
              {compiledIngredients.some(i => i.isSubstituted || activeRecipes[i.slot]?.ingredients.find(o => o.name === i.originalName)?.substitution) && (
                <div className="substitutions-container-card">
                  <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", fontWeight: 600 }}>Available Budget Substitutions</h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                    Swap premium ingredients for budget-friendly alternatives to keep costs low.
                  </p>
                  
                  <div className="subs-grid">
                    {["breakfast", "lunch", "dinner"].map(slot => {
                      const recipe = activeRecipes[slot];
                      if (!recipe) return null;
                      const count = servings[slot];

                      return recipe.ingredients.map((ing, idx) => {
                        if (!ing.substitution) return null;
                        const subKey = `${slot}_${ing.name}`;
                        const isChecked = activeSubstitutions.includes(subKey);
                        const savings = (ing.cost - ing.substitution.cost) * count;

                        return (
                          <div key={`${slot}_${idx}`} className="sub-card">
                            <div className="sub-details-left">
                              <div className="sub-original-name">
                                <span>{ing.name}</span>
                                <span className="sub-swap-arrow">→</span>
                                <span className="sub-replacement-name">{ing.substitution.name}</span>
                              </div>
                              <span className={`sub-savings-badge ${savings < 0 ? "extra-cost" : ""}`}>
                                {savings >= 0 ? `Saves ₹${savings.toFixed(2)}` : `Costs +₹${Math.abs(savings).toFixed(2)}`}
                              </span>
                              <p className="sub-desc"><em>({slot})</em> {ing.substitution.notes}</p>
                            </div>
                            <label className="sub-toggle-switch">
                              <input 
                                type="checkbox" 
                                checked={isChecked} 
                                onChange={() => handleSubstitutionToggle(subKey)}
                              />
                              <span className="toggle-slider"></span>
                            </label>
                          </div>
                        );
                      });
                    })}
                  </div>
                </div>
              )}
              
              {/* Grocery checklist */}
              <div className="grocery-layout">
                <div className="grocery-list-card">
                  <div className="grocery-toolbar">
                    <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.35rem" }}>Weekly Smart Grocery Checklist</h2>
                    <button className="btn btn-secondary" onClick={() => setCheckedIngredients([])} style={{ fontSize: "0.75rem", padding: "0.4rem 0.8rem" }}>
                      Reset Checked
                    </button>
                  </div>
                  
                  {Object.keys(
                    groupedGroceryList.reduce((acc, curr) => {
                      acc[curr.category] = acc[curr.category] || [];
                      acc[curr.category].push(curr);
                      return acc;
                    }, {})
                  ).sort().map(cat => {
                    const items = groupedGroceryList.filter(i => i.category === cat);
                    const checkedCount = items.filter(i => checkedIngredients.includes(i.key)).length;
                    
                    return (
                      <div key={cat} className="grocery-category-block">
                        <h3 className="grocery-category-title">
                          <span>{cat}</span>
                          <span style={{ fontSize: "0.8rem", fontWeight: "normal", color: "var(--text-secondary)" }}>
                            {checkedCount}/{items.length} Owned
                          </span>
                        </h3>
                        
                        <div className="grocery-items-container">
                          {items.map(item => {
                            const isChecked = checkedIngredients.includes(item.key);
                            return (
                              <div 
                                key={item.key} 
                                className={`grocery-item ${isChecked ? "checked" : ""}`}
                                onClick={() => handleIngredientCheck(item.key)}
                              >
                                <div className="grocery-checkbox">
                                  {isChecked && (
                                    <svg viewBox="0 0 24 24" width="10" height="10" stroke="white" strokeWidth="3" fill="none">
                                      <polyline points="20 6 9 17 4 12"></polyline>
                                    </svg>
                                  )}
                                </div>
                                <div className="grocery-item-details">
                                  <span className="grocery-item-name">{item.name}</span>
                                  <div className="grocery-item-right">
                                    <span className="grocery-item-qty">{item.amount.toFixed(1)} {item.unit}</span>
                                    <span className="grocery-item-price">₹{item.cost.toFixed(2)}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  
                  {groupedGroceryList.length === 0 && (
                    <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>
                      No items in grocery list. Select recipes in Meal Planner first.
                    </p>
                  )}
                </div>
                
                {/* Cost breakdown summaries */}
                <div className="grocery-summary-card">
                  <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1.15rem", fontWeight: 600, borderBottom: "1px solid var(--border-color)", paddingBottom: "0.75rem", marginBottom: "0.5rem" }}>
                    Weekly Shopping Budget
                  </h3>
                  
                  <div className="summary-cost-row">
                    <span style={{ color: "var(--text-secondary)" }}>Weekly ingredients subtotal</span>
                    <span style={{ fontWeight: 600 }}>₹{totalSpent.toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-cost-row">
                    <span style={{ color: "var(--text-secondary)" }}>Items checked (Owned)</span>
                    <span style={{ color: "var(--color-success)", fontWeight: 600 }}>₹{ownedDeduction.toFixed(2)}</span>
                  </div>
                  
                  <div className="summary-cost-row total">
                    <span>To Buy (Est. Out of Pocket)</span>
                    <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>₹{shoppingTotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="grocery-action-btns">
                    <button className="btn btn-primary" onClick={handleCopyGroceryList} style={{ width: "100%", padding: "0.75rem" }}>
                      Copy Clean Text List
                    </button>
                    <button className="btn btn-secondary" onClick={() => window.print()} style={{ width: "100%", padding: "0.75rem" }}>
                      Print Shop Checklist
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
        </div>
      </main>

      {/* 📥 Modal: Create Custom Recipe */}
      {showCustomModal && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create Custom {customSlot.toUpperCase()} Recipe</h3>
              <button className="modal-close-btn" onClick={() => setShowCustomModal(false)}>&times;</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Recipe Title</label>
                <input 
                  type="text" 
                  value={customName} 
                  onChange={(e) => setCustomName(e.target.value)} 
                  className="form-control" 
                  placeholder="e.g. Scrambled Egg Wrap"
                />
              </div>
              
              <div className="form-row-2">
                <div className="form-group">
                  <label>Prep Time (mins)</label>
                  <input 
                    type="number" 
                    value={customPrep} 
                    onChange={(e) => setCustomPrep(e.target.value)} 
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Calories</label>
                  <input 
                    type="number" 
                    value={customCalories} 
                    onChange={(e) => setCustomCalories(e.target.value)} 
                    className="form-control"
                  />
                </div>
              </div>
              
              <div className="form-group">
                <label>Ingredients (estimated at ~₹30.00/unit)</label>
                <div className="dynamic-ingredients-editor">
                  {customIngredients.map((ing, idx) => (
                    <div key={idx} className="ingredient-input-row">
                      <input 
                        type="text" 
                        value={ing.name} 
                        onChange={(e) => handleCustomIngredientChange(idx, "name", e.target.value)}
                        className="form-control" 
                        placeholder="Garlic"
                      />
                      <input 
                        type="number" 
                        value={ing.amount} 
                        onChange={(e) => handleCustomIngredientChange(idx, "amount", e.target.value)}
                        className="form-control" 
                        placeholder="2"
                      />
                      <select 
                        value={ing.unit || "pcs"} 
                        onChange={(e) => handleCustomIngredientChange(idx, "unit", e.target.value)}
                        className="form-control"
                      >
                        <option value="pcs">pcs</option>
                        <option value="cups">cups</option>
                        <option value="tsp">tsp</option>
                        <option value="tbsp">tbsp</option>
                        <option value="oz">oz</option>
                        <option value="g">g</option>
                        <option value="can">can</option>
                        <option value="pinch">pinch</option>
                      </select>
                      <button className="btn-remove-ing" onClick={() => handleRemoveCustomIngredientLine(idx)}>&times;</button>
                    </div>
                  ))}
                  
                  <button className="add-ingredient-row-btn" onClick={handleAddCustomIngredientLine}>
                    + Add Ingredient Line
                  </button>
                </div>
              </div>
              
              <div className="form-group">
                <label>Instructions (One step per line)</label>
                <textarea 
                  value={customSteps} 
                  onChange={(e) => setCustomSteps(e.target.value)} 
                  className="form-control" 
                  rows="4" 
                  placeholder="Step 1: Slice vegetables&#10;Step 2: Sauté in pan"
                ></textarea>
              </div>
              
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setShowCustomModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSaveCustomRecipe}>Save Recipe</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🤖 Modal: Pydantic AI Single Recipe Generation */}
      {showAiModal && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>🤖 Generate {aiSlot.toUpperCase()} for {selectedDay} with Pydantic AI</h3>
              <button className="modal-close-btn" onClick={() => setShowAiModal(false)}>&times;</button>
            </div>
            
            <div className="modal-body">
              {aiGenerating ? (
                <div className="ai-loader-container">
                  <div className="ai-spinner"></div>
                  <div className="ai-loader-text">AI Agent Generating Recipe...</div>
                  <div className="ai-loader-subtext">Pydantic AI is assembling ingredients, calculating costs in INR, and structuring cooking steps.</div>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label>Dietary Preferences / Core Ingredients</label>
                    <input 
                      type="text" 
                      value={aiPreferences} 
                      onChange={(e) => setAiPreferences(e.target.value)} 
                      className="form-control" 
                      placeholder="e.g. Vegetarian, High-Protein, Keto, Spicy, use leftovers"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Budget Tier Constraint</label>
                    <select 
                      value={aiBudgetTier} 
                      onChange={(e) => setAiBudgetTier(e.target.value)} 
                      className="form-control"
                    >
                      <option value="low">Low Budget (Simple, cheap ingredients)</option>
                      <option value="mid">Mid-Range (Standard balanced meal)</option>
                      <option value="premium">Premium (Higher-end ingredients)</option>
                    </select>
                  </div>
                  
                  <div className="form-actions" style={{ marginTop: "2rem" }}>
                    <button className="btn btn-secondary" onClick={() => setShowAiModal(false)}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleAiGeneration}>
                      Compile Recipe
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🤖 Modal: Pydantic AI Weekly Planner Generation */}
      {showWeeklyAiModal && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>🤖 Generate Weekly Plan with Pydantic AI</h3>
              <button className="modal-close-btn" onClick={() => setShowWeeklyAiModal(false)}>&times;</button>
            </div>
            
            <div className="modal-body">
              {aiWeeklyGenerating ? (
                <div className="ai-loader-container">
                  <div className="ai-spinner"></div>
                  <div className="ai-loader-text">AI Agent Generating Weekly Plan...</div>
                  <div className="ai-loader-subtext">Pydantic AI is assembling unique recipes for Monday - Sunday and optimizing to fit your budget.</div>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label>Dietary Preferences / Core Ingredients</label>
                    <input 
                      type="text" 
                      value={aiWeeklyPreferences} 
                      onChange={(e) => setAiWeeklyPreferences(e.target.value)} 
                      className="form-control" 
                      placeholder="e.g. Vegetarian, High-Protein, Keto, Spicy, reuse ingredients"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Weekly Budget Constraint (₹)</label>
                    <input 
                      type="number" 
                      value={weeklyBudgetLimit} 
                      onChange={(e) => setWeeklyBudgetLimit(Math.max(0, parseFloat(e.target.value) || 0))} 
                      className="form-control" 
                      min="0"
                      step="50"
                    />
                  </div>
                  
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "1rem" }}>
                    The AI agent will generate a full 7-day schedule (breakfast, lunch, dinner) and make sure the total estimated cost is within the budget limit.
                  </p>
                  
                  <div className="form-actions" style={{ marginTop: "2rem" }}>
                    <button className="btn btn-secondary" onClick={() => setShowWeeklyAiModal(false)}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleWeeklyAiGeneration}>
                      Generate Week Plan
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
