from flask import Flask, jsonify, request, render_template
from scraper import scrape

app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/search")
def api_search():
    name = request.args.get("name", "").strip()
    if not name:
        return jsonify({"error": "missing ?name="}), 400

    data = scrape(name)
    return jsonify({
        "query": name,
        "count": len(data),
        "results": data
    })

if __name__ == "__main__":
    app.run(debug=True, use_reloader = False)
