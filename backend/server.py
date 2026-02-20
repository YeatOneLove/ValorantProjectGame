
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import random, uuid
from pathlib import Path

MATCHES = {}

app = Flask(__name__)
CORS(app)

FRONTEND_DIR = (Path(__file__).resolve().parent.parent / "frontend").resolve()


@app.route('/', methods=['GET'])
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route('/styles.css', methods=['GET'])
def styles():
    return send_from_directory(FRONTEND_DIR, "styles.css")


@app.route('/logic.js', methods=['GET'])
def logic():
    return send_from_directory(FRONTEND_DIR, "logic.js")


@app.route('/health', methods=['GET'])
def health_check():
    """
    Returns the status of the server to confirm it is running.
    """
    return jsonify({
        "status": "online",
        "message": "Valorant Clash Server Ready"
    })
@app.route('/hello')
def hello_world():  # put application's code here
    return 'Valorant Economy Manager!'


@app.route('/killer')
def killer():  # put application's code here
    return 'Valorant KILLER!'

@app.route('/create_match', methods=['POST'])
def create_match():
    data = request.get_json(silent=True) or {}
    player_name = data.get("player_name")

    if not player_name:
        return jsonify({"error": "player_name is required"}), 400

    # Create a unique room code
    room_code = generate_room_code()
    while room_code in MATCHES:
        room_code = generate_room_code()

    # Create the match object
    MATCHES[room_code] = {
        "player1_name": player_name,
        "player2_name": None,
        "scores": {"p1": 0, "p2": 0},
        "rounds": [],
        "current_turn": {"p1": None, "p2": None}
    }

    return jsonify({
        "room_code": room_code,
        "match": MATCHES[room_code]
    }), 201


@app.route('/join_match', methods=['POST'])
def join_match():
    data = request.get_json(silent=True) or {}
    room_code = data.get("room_code")
    player_name = data.get("player_name")

    if not room_code:
        return jsonify({"error": "room_code is required"}), 400
    if not player_name:
        return jsonify({"error": "player_name is required"}), 400

    match = MATCHES.get(room_code)
    if not match:
        return jsonify({"error": "Match not found"}), 404

    if match.get("player2_name") is not None:
        return jsonify({"error": "Match is full"}), 409

    match["player2_name"] = player_name

    return jsonify({
        "room_code": room_code,
        "match": match
    }), 200


@app.route('/match/<room_code>', methods=['GET'])
def get_match(room_code):
    match = MATCHES.get(room_code)
    if not match:
        return jsonify({"error": "Match not found"}), 404

    return jsonify({
        "room_code": room_code,
        "match": match
    }), 200


@app.route('/get-game-state/<room_id>', methods=['GET'])
def get_game_state(room_id):
    match = MATCHES.get(room_id)
    if not match:
        return jsonify({"error": "Match not found"}), 404

    return jsonify(MATCHES[room_id]), 200


@app.route('/submit-move', methods=['POST'])
def submit_move():
    data = request.get_json(silent=True) or {}
    room_id = data.get("room_id")
    player = data.get("player")
    move = data.get("move")

    if not room_id:
        return jsonify({"error": "room_id is required"}), 400
    if player not in {"p1", "p2"}:
        return jsonify({"error": "player must be 'p1' or 'p2'"}), 400
    if move not in {"A", "B", "Mid"}:
        return jsonify({"error": "move must be 'A', 'B', or 'Mid'"}), 400

    match = MATCHES.get(room_id)
    if not match:
        return jsonify({"error": "Match not found"}), 404

    match["current_turn"][player] = move

    if match["current_turn"]["p1"] is not None and match["current_turn"]["p2"] is not None:
        calculate_round_winner(room_id)

    return jsonify({
        "room_id": room_id,
        "match": MATCHES[room_id]
    }), 200


def calculate_round_winner(room_id):
    match = MATCHES[room_id]
    p1_move = match["current_turn"]["p1"]  # Attacker
    p2_move = match["current_turn"]["p2"]  # Defender

    round_num = len(match["rounds"]) + 1
    p1_name = match.get("player1_name") or "Player 1"
    p2_name = match.get("player2_name") or "Player 2"

    if p1_move == p2_move:
        match["scores"]["p2"] += 1
        winner_text = "Defender Wins."
    else:
        match["scores"]["p1"] += 1
        winner_text = "Attacker Wins."

    match["rounds"].append(
        f"Round {round_num}: {p1_name} planted {p1_move}, {p2_name} defended {p2_move}. {winner_text}"
    )

    match["current_turn"]["p1"] = None
    match["current_turn"]["p2"] = None




def generate_room_code(length=4):
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    return "".join(random.choice(letters) for _ in range(length))


if __name__ == '__main__':
    app.run(host="0.0.0.0", port=5000)
