import os, json, base64, io
import numpy as np
from flask import Flask, request, jsonify, render_template, send_from_directory
import joblib
from PIL import Image

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10MB

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model", "skin_disease_model.pkl")
INFO_PATH  = os.path.join(os.path.dirname(__file__), "model", "disease_info.json")
LABEL_PATH = os.path.join(os.path.dirname(__file__), "model", "label_map.json")

model = joblib.load(MODEL_PATH)
with open(INFO_PATH)  as f: DISEASE_INFO = json.load(f)
with open(LABEL_PATH) as f: LABEL_MAP    = json.load(f)
IDX_TO_LABEL = LABEL_MAP["idx_to_label"]

def extract_features(img: Image.Image) -> np.ndarray:
    """Extract 12 color + texture features from a PIL image."""
    img = img.convert("RGB").resize((128, 128))
    arr = np.array(img, dtype=np.float32) / 255.0
    r, g, b = arr[:,:,0], arr[:,:,1], arr[:,:,2]
    r_m, g_m, b_m = r.mean(), g.mean(), b.mean()
    brightness   = (r_m + g_m + b_m) / 3
    redness      = min(1.0, (r_m - g_m + r_m - b_m) / 2 + 0.5)
    texture      = float(np.std(arr) * 5)
    border_irr   = float(np.std(np.gradient(arr.mean(axis=2))) * 3)
    lesion_size  = float(np.mean(arr > 0.7))
    feats = np.array([[
        r_m, g_m, b_m,
        r_m - g_m, r_m - b_m, brightness,
        min(1.0, texture), min(1.0, redness),
        r_m * min(1.0, texture),
        g_m * (1 - min(1.0, redness)),
        min(1.0, border_irr), min(1.0, lesion_size)
    ]])
    return feats

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()
        img_b64 = data.get("image", "")
        if "," in img_b64:
            img_b64 = img_b64.split(",")[1]
        img_bytes = base64.b64decode(img_b64)
        img = Image.open(io.BytesIO(img_bytes))
        feats = extract_features(img)
        proba = model.predict_proba(feats)[0]
        top3_idx = np.argsort(proba)[::-1][:3]
        top3 = []
        for idx in top3_idx:
            name = IDX_TO_LABEL[str(idx)]
            info = DISEASE_INFO.get(name, {})
            top3.append({
                "disease":     name,
                "confidence":  round(float(proba[idx]) * 100, 2),
                "description": info.get("description", ""),
                "treatments":  info.get("treatments", []),
                "severity":    info.get("severity", "unknown"),
                "dermnet_ref": info.get("dermnet_ref", "")
            })
        return jsonify({"success": True, "results": top3})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/diseases", methods=["GET"])
def diseases():
    return jsonify(DISEASE_INFO)

if __name__ == "__main__":
    import os
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)
