import os
import google.generativeai as genai
from dotenv import load_dotenv
import schemas  
from typing import List  
import models 


load_dotenv()


GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
if not GOOGLE_API_KEY:
    raise ValueError("GOOGLE_API_KEY not found in .env file. Please create a .env file.")

genai.configure(api_key=GOOGLE_API_KEY)


generation_config = {
    "temperature": 0.7,
    "top_p": 1,
    "top_k": 1,
    "max_output_tokens": 2048,
}

model = genai.GenerativeModel(
    model_name="gemini-2.5-flash", # Using the updated model name
    generation_config=generation_config
)

def generate_ai_insight(data: schemas.DashboardData) -> tuple[str, str]: # <-- RETURN TYPE CHANGED
    """
    Takes the user's dashboard data, formats it into a prompt,
    sends it to the AI, and returns the prompt and the AI response.
    """

    # --- 1. Format the Data into a Prompt ---
    prompt = f"""
    You are "Nova AI", a world-class virtual fitness trainer and nutritionist.
    Analyze the following user data and provide a concise, motivational insight
    and one actionable tip for tomorrow.

    USER PROFILE:
    - Goal: {data.profile.goal}
    - Weight: {data.profile.weight_kg} kg
    - Activity Level: {data.profile.activity_level}

    RECENT WORKOUTS:
    """

    if not data.recent_workouts:
        prompt += "- No workouts logged recently.\n"
    else:
        # Limit history sent to AI if needed, e.g., last 5
        for workout in data.recent_workouts[:5]:
            prompt += f"- {workout.workout_date}: {workout.title} ({workout.details})\n"

    prompt += "\nRECENT MEALS:\n"

    if not data.recent_meals:
        prompt += "- No meals logged recently.\n"
    else:
         # Limit history sent to AI if needed, e.g., last 5
        for meal in data.recent_meals[:5]:
            prompt += (
                f"- {meal.log_date}: {meal.title} ({meal.details}) - "
                f"Calories: {meal.calories}, Protein: {meal.protein_g}g\n"
            )
    
    # Consider adding sleep/weight data to the prompt too for better insights
    # prompt += "\nRECENT SLEEP:\n" ...
    # prompt += "\nRECENT WEIGHT:\n" ...


    prompt += """
    \nINSIGHT AND ACTIONABLE TIP:
    """

    print("--- Sending Prompt to AI ---")
    print(prompt)
    print("----------------------------")

    # --- 2. Send to AI ---
    try:
        ai_response = model.generate_content(prompt)
        # Handle potential safety blocks or empty responses
        response_text = ai_response.text if ai_response.candidates and ai_response.candidates[0].content else "Could not generate a response."
    except Exception as e:
        print(f"Error generating AI content: {e}")
        response_text = "There was an error generating your insight. Please try again."

    return prompt, response_text # <-- RETURN BOTH PROMPT AND RESPONSE



def generate_chat_response(
    user_data: schemas.DashboardData,
    chat_history: List[models.ChatHistory], # Use the DB model here
    user_message: str
) -> str:
    """Generates an AI response for the chatbot based on context and history."""

    # --- 1. Format Context and History ---
    # Basic context prompt
    context_prompt = f"""
    You are "Nova AI", a helpful virtual fitness and nutrition assistant.
    Use the following user data and conversation history to answer the user's question concisely.

    USER PROFILE:
    - Goal: {user_data.profile.goal}
    - Weight: {user_data.profile.weight_kg} kg
    - Activity Level: {user_data.profile.activity_level}

    RECENT WORKOUTS (Limit 3):
    """
    if not user_data.recent_workouts: context_prompt += "- None\n"
    else:
        for workout in user_data.recent_workouts[:3]: context_prompt += f"- {workout.workout_date}: {workout.title}\n"

    context_prompt += "\nRECENT MEALS (Limit 3):\n"
    if not user_data.recent_meals: context_prompt += "- None\n"
    else:
        for meal in user_data.recent_meals[:3]: context_prompt += f"- {meal.log_date}: {meal.title} ({meal.calories} cals, {meal.protein_g}g P)\n"

    # Format chat history (limit length if needed)
    history_text = "\nCONVERSATION HISTORY (newest first):\n"
    # Let's take the last 5 turns (10 messages)
    for entry in chat_history[-10:]:
         history_text += f"- {entry.role}: {entry.message}\n"

    # Combine context, history, and the new message
    full_prompt = context_prompt + history_text + f"\nUSER QUESTION:\n- user: {user_message}\n\nAI RESPONSE:\n- ai:"

    print("--- Sending CHAT Prompt to AI ---")
    # print(full_prompt) # Can be very long, print truncated if needed
    print(f"User Question: {user_message}")
    print("---------------------------------")

    # --- 2. Send to AI ---
    try:
        # Using the same model instance as before
        ai_response = model.generate_content(full_prompt)
        response_text = ai_response.text if ai_response.candidates and ai_response.candidates[0].content else "Sorry, I couldn't generate a response."
    except Exception as e:
        print(f"Error generating AI chat response: {e}")
        response_text = "Sorry, there was an error processing your request."

    return response_text