
from flask import Flask, request, jsonify
from flask_cors import CORS
import random, uuid

app = Flask(__name__)
CORS(app)
#

@app.route('/', methods=['GET'])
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



if __name__ == '__main__':
    app.run()
