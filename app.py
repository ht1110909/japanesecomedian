from flask import Flask, render_template, request, jsonify
from scraper import scrape

app = Flask(__name__)

@app.route('/')
def index():
    return render_template("index.html")

@app.route('/api/search')
def api_search():
    query = request.args.get('q', '')
    if not query:
        return jsonify([])

    # Use your existing scraper
    results = scrape(query)
    return jsonify(results)

if __name__ == '__main__':
    app.run(debug=True)
