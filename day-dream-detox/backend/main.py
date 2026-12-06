from fastapi import FastAPI, HTTPException, File, UploadFile
from pydantic import BaseModel
from pymongo import MongoClient
import bcrypt
from datetime import datetime, timezone, timedelta
import random
import os
import json
import httpx
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv
from fastapi.responses import StreamingResponse

load_dotenv()
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/")
SMTP_EMAIL = os.getenv("SMTP_EMAIL", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")


from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = MongoClient(MONGODB_URI)
db = client["daydream_detox"]
users_collection = db["users"]
emotions_collection = db["emotions"]
chats_collection = db["chats"]
journals_collection = db["journals"]
tasks_collection = db["tasks"]

# In-memory routine cache: {email: {"data": {...}, "ts": datetime}}
routine_cache: dict = {}
ROUTINE_CACHE_TTL_SECONDS = 3600  # 1 hour

# In-memory OTP store: {email: {"otp": "123456", "expires_at": datetime}}
otp_store: dict = {}
# Set of emails that have completed OTP verification (cleared after signup)
verified_emails: set = set()

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class OTPRequest(BaseModel):
    email: str

class OTPVerify(BaseModel):
    email: str
    otp: str

class JournalCreate(BaseModel):
    email: str
    content: str

class TaskCreate(BaseModel):
    email: str
    title: str
    duration: str

class TaskToggle(BaseModel):
    email: str
    task_id: str
    completed: bool

def hash_password(password: str) -> str:
    pw_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8")
        )
    except Exception:
        # Legacy plain-text fallback for old accounts
        return plain_password == hashed_password

def send_otp_email(to_email: str, otp: str) -> None:
    """Send OTP email via Gmail SMTP."""
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        raise Exception("SMTP credentials not configured. Add SMTP_EMAIL and SMTP_PASSWORD to .env")

    subject = "Day Dream Detox — Your Verification Code"
    html_body = f"""
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;background:#f9f9f9;padding:32px;border-radius:12px;">
      <h2 style="color:#4F46E5;margin-bottom:8px;">Day Dream Detox</h2>
      <p style="color:#555;font-size:15px;">Your email verification code is:</p>
      <div style="font-size:40px;font-weight:bold;letter-spacing:10px;color:#1e1e2e;text-align:center;padding:20px 0;">{otp}</div>
      <p style="color:#888;font-size:13px;">This code expires in <strong>10 minutes</strong>. If you didn't request this, please ignore this email.</p>
    </div>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = SMTP_EMAIL
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(SMTP_EMAIL, SMTP_PASSWORD)
        server.sendmail(SMTP_EMAIL, to_email, msg.as_string())

@app.post("/send-otp")
async def send_otp(req: OTPRequest):
    """Generate and email a 6-digit OTP for email verification."""
    email = req.email.strip().lower()

    if not email.endswith("@gmail.com"):
        raise HTTPException(status_code=400, detail="Only @gmail.com email addresses are allowed")

    # Generate 6-digit OTP
    otp = str(random.randint(100000, 999999))
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    otp_store[email] = {"otp": otp, "expires_at": expires_at}

    try:
        send_otp_email(email, otp)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send OTP email: {str(e)}")

    return {"message": f"OTP sent to {email}"}


@app.post("/verify-otp")
async def verify_otp(req: OTPVerify):
    """Verify the OTP entered by the user."""
    email = req.email.strip().lower()
    entry = otp_store.get(email)

    if not entry:
        raise HTTPException(status_code=400, detail="No OTP found for this email. Please request a new one.")

    if datetime.now(timezone.utc) > entry["expires_at"]:
        del otp_store[email]
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")

    if req.otp.strip() != entry["otp"]:
        raise HTTPException(status_code=400, detail="Incorrect OTP. Please try again.")

    # Mark this email as verified and clean up OTP
    del otp_store[email]
    verified_emails.add(email)
    return {"message": "Email verified successfully"}


@app.post("/signup")
async def signup(user: UserCreate):
    # Email validation: must be @gmail.com
    email = user.email.strip().lower()
    if not email.endswith("@gmail.com"):
        raise HTTPException(status_code=400, detail="Only @gmail.com email addresses are allowed")

    # Check email has been verified via OTP
    if email not in verified_emails:
        raise HTTPException(status_code=400, detail="Email not verified. Please verify your email with OTP first.")

    # Password strength: at least 8 characters
    if len(user.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

    if users_collection.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    if users_collection.find_one({"username": user.username}):
        raise HTTPException(status_code=400, detail="Username already taken")

    hashed_pw = hash_password(user.password)
    user_data = {
        "username": user.username,
        "email": email,
        "password": hashed_pw,
        "created_at": datetime.now(timezone.utc),
        "email_verified": True
    }
    users_collection.insert_one(user_data)
    # Clean up verified set after successful signup
    verified_emails.discard(email)
    return {"message": "User created successfully", "username": user.username}

@app.post("/login")
async def login(user: UserLogin):
    db_user = users_collection.find_one({"email": user.email})
    if not db_user:
        raise HTTPException(status_code=404, detail="Email not found")

    # Support both bcrypt hashed passwords and plain text (for legacy accounts)
    stored_pw = db_user["password"]
    password_valid = False
    try:
        password_valid = verify_password(user.password, stored_pw)
    except Exception:
        # Legacy plain-text comparison as fallback
        password_valid = (user.password == stored_pw)

    if not password_valid:
        raise HTTPException(status_code=401, detail="Incorrect password")

    return {"message": "Login successful", "username": db_user["username"], "email": db_user["email"]}

@app.post("/detect-emotion")
async def detect_emotion(file: UploadFile = File(...), email: str = None):
    import base64

    EMOTIONS_LIST = ["happy", "sad", "angry", "fear", "surprise", "neutral", "disgust"]

    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured in .env")

    try:
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty image file")

        image_b64 = base64.b64encode(image_bytes).decode()
        mime_type = file.content_type or "image/jpeg"

        prompt = """Analyze the face in this image and detect the person's emotion.

Respond ONLY with a valid JSON object (no markdown, no explanation):
{
  "dominant_emotion": "happy|sad|angry|fear|surprise|neutral|disgust",
  "emotions": {
    "happy": <number 0-100>,
    "sad": <number 0-100>,
    "angry": <number 0-100>,
    "fear": <number 0-100>,
    "surprise": <number 0-100>,
    "neutral": <number 0-100>,
    "disgust": <number 0-100>
  }
}

Rules:
- All 7 scores must be present and sum to 100
- dominant_emotion must be the emotion with the highest score
- If no face is visible, set neutral=100 and everything else=0"""

        gemini_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent"

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": mime_type,
                                "data": image_b64
                            }
                        }
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.1
            }
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                gemini_url,
                headers={
                    "Content-Type": "application/json",
                    "X-goog-api-key": GEMINI_API_KEY
                },
                json=payload
            )

        if response.status_code != 200:
            print("Gemini error:", response.text)
            raise ValueError(f"Gemini API error {response.status_code}: {response.text[:200]}")

        resp_json = response.json()
        content = resp_json["candidates"][0]["content"]["parts"][0]["text"]
        content = content.strip().replace("```json", "").replace("```", "").strip()

        result = json.loads(content)

        emotions = result.get("emotions", {})
        dominant_emotion = result.get("dominant_emotion", "neutral")

        for emo in EMOTIONS_LIST:
            emotions.setdefault(emo, 0.0)

        total = sum(emotions.values())
        if total <= 0:
            emotions = {e: (100.0 if e == "neutral" else 0.0) for e in EMOTIONS_LIST}
            dominant_emotion = "neutral"
        else:
            emotions = {k: round((v / total) * 100, 2) for k, v in emotions.items()}
            dominant_emotion = max(emotions, key=emotions.get)

        if email:
            emotions_collection.insert_one({
                "email": email,
                "emotion": dominant_emotion,
                "dominant_emotion": dominant_emotion,
                "emotions": emotions,
                "timestamp": datetime.now(timezone.utc)
            })

        return {
            "dominant_emotion": dominant_emotion,
            "all_emotions": emotions,
            "message": "Emotion detected successfully"
        }

    except Exception as e:
        print(f"Emotion detection error: {e}")
        fallback = {emo: (100.0 if emo == "neutral" else 0.0) for emo in EMOTIONS_LIST}
        if email:
            emotions_collection.insert_one({
                "email": email,
                "emotion": "neutral",
                "dominant_emotion": "neutral",
                "emotions": fallback,
                "timestamp": datetime.now(timezone.utc)
            })
        return {
            "dominant_emotion": "neutral",
            "all_emotions": fallback,
            "message": f"Detection failed: {str(e)}"
        }

@app.get("/emotion-history/{email}")
async def get_emotion_history(email: str):
    emotions = list(emotions_collection.find({"email": email}).sort("timestamp", -1).limit(10))
    for emotion in emotions:
        emotion["_id"] = str(emotion["_id"])
        if isinstance(emotion.get("timestamp"), datetime):
            emotion["timestamp"] = emotion["timestamp"].isoformat()
    return {"emotions": emotions}

@app.get("/user/stats/{email}")
async def get_user_stats(email: str):
    """
    Returns focus_score and daily_streak for a user based on their emotion scan history.
    - streak: number of distinct calendar days the user has scanned
    - focus_score: min(streak * 10, 100) as a simple proxy
    """
    emotions = list(emotions_collection.find({"email": email}).sort("timestamp", -1))

    # Count distinct days
    distinct_days = set()
    for e in emotions:
        ts = e.get("timestamp")
        if isinstance(ts, datetime):
            distinct_days.add(ts.date())
        elif isinstance(ts, str):
            try:
                dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                distinct_days.add(dt.date())
            except Exception:
                pass

    streak = len(distinct_days)
    total_scans = len(emotions)
    # Focus score: each scan contributes, capped at 100
    focus_score = min(total_scans * 5, 100)

    return {
        "streak": streak,
        "focus_score": focus_score,
        "total_scans": total_scans
    }

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    email: str
    message: str
    history: list[ChatMessage] = []

@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    if not OPENROUTER_API_KEY:
        raise HTTPException(status_code=500, detail="OpenRouter API Key not configured")

    async def generate_response():
        messages = [{"role": "system", "content": "You are a helpful AI therapeutic companion for Day Dream Detox. Your goal is to help users manage maladaptive daydreaming, provide focus techniques, and offer emotional support. Be empathetic, concise, and practical."}]

        for msg in request.history:
            # OpenRouter/OpenAI API expects 'assistant', not 'bot'
            api_role = "assistant" if msg.role == "bot" else msg.role
            messages.append({"role": api_role, "content": msg.content})

        messages.append({"role": "user", "content": request.message})

        try:
            async with httpx.AsyncClient() as http_client:
                async with http_client.stream(
                    "POST",
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "HTTP-Referer": "http://localhost:3000",
                        "X-Title": "Day Dream Detox",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "openai/gpt-3.5-turbo",
                        "messages": messages,
                        "stream": True
                    },
                    timeout=60.0
                ) as response:
                    if response.status_code != 200:
                        error_body = await response.aread()
                        yield json.dumps({"error": f"API Error: {response.status_code} - {error_body.decode()}"}) + "\n"
                        return

                    full_response = ""
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data = line[6:]
                            if data == "[DONE]":
                                break
                            try:
                                json_data = json.loads(data)
                                content = json_data.get("choices", [{}])[0].get("delta", {}).get("content", "")
                                if content:
                                    full_response += content
                                    yield json.dumps({"chunk": content}) + "\n"
                            except json.JSONDecodeError:
                                continue

                    # Save conversation to DB
                    if full_response:
                        chat_entry = {
                            "email": request.email,
                            "user_message": request.message,
                            "bot_response": full_response,
                            "timestamp": datetime.now(timezone.utc)
                        }
                        chats_collection.insert_one(chat_entry)

        except Exception as e:
            yield json.dumps({"error": str(e)}) + "\n"

    return StreamingResponse(generate_response(), media_type="application/x-ndjson")

@app.get("/chat/history/{email}")
async def get_chat_history(email: str):
    chats = list(chats_collection.find({"email": email}).sort("timestamp", 1))
    formatted_history = []
    for chat in chats:
        ts = chat.get("timestamp")
        ts_str = ts.isoformat() if isinstance(ts, datetime) else str(ts)
        formatted_history.append({"role": "user", "content": chat["user_message"], "timestamp": ts_str})
        formatted_history.append({"role": "bot", "content": chat["bot_response"], "timestamp": ts_str})
    return {"history": formatted_history}

@app.post("/journal")
async def create_journal(entry: JournalCreate):
    journal_data = {
        "email": entry.email,
        "content": entry.content,
        "timestamp": datetime.now(timezone.utc)
    }
    result = journals_collection.insert_one(journal_data)
    return {"message": "Journal saved", "id": str(result.inserted_id)}

@app.post("/log-emotion")
async def log_manual_emotion(entry: dict):
    # expect { "email": "...", "emotion": "happy" }
    email = entry.get("email")
    emotion = entry.get("emotion")
    if not email or not emotion:
        raise HTTPException(status_code=400, detail="Missing email or emotion")
        
    emotion_data = {
        "email": email,
        "timestamp": datetime.now(timezone.utc),
        "dominant_emotion": emotion.lower(),
        "emotions": {emotion.lower(): 100},  # 100% confidence for manual log
        "source": "manual"
    }
    emotions_collection.insert_one(emotion_data)
    return {"message": "Emotion logged successfully"}

@app.get("/journal/{email}")
async def get_journals(email: str):
    journals = list(journals_collection.find({"email": email}).sort("timestamp", -1))
    for j in journals:
        j["_id"] = str(j["_id"])
        if isinstance(j.get("timestamp"), datetime):
            j["timestamp"] = j["timestamp"].isoformat()
    return {"journals": journals}

@app.post("/tasks")
async def create_task(task: TaskCreate):
    task_data = {
        "email": task.email,
        "title": task.title,
        "duration": task.duration,
        "completed": False,
        "timestamp": datetime.now(timezone.utc)
    }
    result = tasks_collection.insert_one(task_data)
    return {"message": "Task created", "id": str(result.inserted_id)}

@app.get("/tasks/{email}")
async def get_tasks(email: str):
    tasks = list(tasks_collection.find({"email": email}).sort("timestamp", 1))
    for t in tasks:
        t["id"] = str(t["_id"])  # Mapping _id to id for frontend
        del t["_id"]
        if isinstance(t.get("timestamp"), datetime):
            t["timestamp"] = t["timestamp"].isoformat()
    return {"tasks": tasks}

@app.put("/tasks/toggle")
async def toggle_task(toggle_req: TaskToggle):
    from bson.objectid import ObjectId
    try:
        tasks_collection.update_one(
            {"_id": ObjectId(toggle_req.task_id), "email": toggle_req.email},
            {"$set": {"completed": toggle_req.completed}}
        )
        return {"message": "Task updated successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid task ID")

@app.get("/routine/{email}")
async def get_ai_routine(email: str, force: bool = False):
    """
    Generates a personalized daily therapy routine using AI,
    based on the user's recent emotion logs and journal entries.
    Results are cached per email for 1 hour.
    """
    if not OPENROUTER_API_KEY:
        raise HTTPException(status_code=500, detail="OpenRouter API Key not configured")

    # Check cache unless forced refresh
    if not force and email in routine_cache:
        cached = routine_cache[email]
        age = (datetime.now(timezone.utc) - cached["ts"]).total_seconds()
        if age < ROUTINE_CACHE_TTL_SECONDS:
            return cached["data"]

    # Fetch recent emotion logs
    emotions = list(emotions_collection.find({"email": email}).sort("timestamp", -1).limit(10))
    for e in emotions:
        e["_id"] = str(e["_id"])
        if isinstance(e.get("timestamp"), datetime):
            e["timestamp"] = e["timestamp"].isoformat()

    # Fetch recent journal entries
    journals = list(journals_collection.find({"email": email}).sort("timestamp", -1).limit(3))
    for j in journals:
        j["_id"] = str(j["_id"])
        if isinstance(j.get("timestamp"), datetime):
            j["timestamp"] = j["timestamp"].isoformat()

    # Build AI prompt
    emotion_summary = ", ".join([e.get("dominant_emotion", "unknown") for e in emotions]) if emotions else "No emotion data yet"
    journal_snippets = "\n".join([f"- {j['content'][:200]}" for j in journals]) if journals else "No journal entries yet"

    prompt = f"""You are an expert therapeutic AI specializing in Maladaptive Daydreaming (MD) treatment.

Based on the following user data, generate a personalized daily therapy routine.

Recent Emotion History (most recent first): {emotion_summary}

Recent Journal Entries:
{journal_snippets}

Respond ONLY with a valid JSON object in this exact format (no markdown, no explanation):
{{
  "title": "<short personalized plan title>",
  "description": "<2-sentence personalized description explaining why this plan suits the user>",
  "plan_type": "<one of: Mindfulness-Based, Cognitive Behavioral, Focus-Training, Emotional Regulation>",
  "insights": "<2-3 key personal insights about the user's emotional patterns>",
  "tasks": [
    {{"title": "<task name>", "duration": "<X min>", "type": "<mindfulness|focus|journaling|breathing|grounding>"}},
    {{"title": "<task name>", "duration": "<X min>", "type": "<type>"}},
    {{"title": "<task name>", "duration": "<X min>", "type": "<type>"}},
    {{"title": "<task name>", "duration": "<X min>", "type": "<type>"}}
  ]
}}"""

    try:
        async with httpx.AsyncClient() as http_client:
            response = await http_client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "Day Dream Detox",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "openai/gpt-3.5-turbo",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7
                },
                timeout=30.0
            )

            if response.status_code != 200:
                raise HTTPException(status_code=500, detail="AI service error")

            content = response.json()["choices"][0]["message"]["content"].strip()
            # Strip markdown code fences if present
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
            routine = json.loads(content)

            # Cache the result
            routine_cache[email] = {"data": routine, "ts": datetime.now(timezone.utc)}
            return routine

    except json.JSONDecodeError:
        # Fallback routine if AI returns malformed JSON
        fallback = {
            "title": "Daily Mindfulness Routine",
            "description": "A balanced daily plan to help you build focus and manage daydreaming tendencies.",
            "plan_type": "Mindfulness-Based",
            "insights": "Keep tracking your emotions daily to get personalized insights tailored to your patterns.",
            "tasks": [
                {"title": "Morning Breathing Exercise", "duration": "5 min", "type": "breathing"},
                {"title": "Mindfulness Body Scan", "duration": "10 min", "type": "mindfulness"},
                {"title": "Focus Session", "duration": "25 min", "type": "focus"},
                {"title": "Evening Gratitude Journal", "duration": "10 min", "type": "journaling"},
            ]
        }
        routine_cache[email] = {"data": fallback, "ts": datetime.now(timezone.utc)}
        return fallback
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

