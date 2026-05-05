# DermAI - Skin Disease Detection

## Deploy to Render.com (Free, Permanent Link)

### Step 1 — Upload to GitHub
1. Go to github.com → Sign up free
2. Click New Repository → name it dermai-website
3. Set to Public → Create Repository
4. Drag and drop all project files into GitHub

### Step 2 — Deploy on Render
1. Go to render.com → Sign up free
2. Click New → Web Service
3. Connect GitHub → select dermai-website repo
4. Settings:
   - Runtime: Python 3
   - Build Command: pip install -r requirements.txt
   - Start Command: gunicorn app:app
5. Click Create Web Service
6. Wait 2-3 mins → get live URL like https://dermai-website.onrender.com

### Run Locally
pip install -r requirements.txt
python app.py
Open http://localhost:5000
