from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from .create_group import create_groups
from .generate_path import (
    ORSError,
    calculate_shortest_path,
    uppsala_nations_coordinates,
    get_ors_walking_distances,
)
from .generate_xlxs import (
    build_time_table_list,
    calculate_stop_interval,
)

app = Flask(__name__)
CORS(app)

@app.route('/', methods=['GET'])
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'}), 200

@app.route('/api/generate-groups', methods=['POST'])
def generate_groups():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    
    file = request.files['file']
    num_groups = request.form.get('num_groups', type=int)

    if not num_groups or num_groups < 1:
        return jsonify({'error': 'Invalid number of groups'}), 400

    try:
        name_col = request.form.get('name_col', type=int)
        partner_col = request.form.get('partner_col', type=int)  # None if empty
        has_header = request.form.get('has_header', 'true') == 'true'
        delimiter = request.form.get('delimiter', ',')

        if name_col is None or name_col < 0:
            return jsonify({'error': 'Invalid name column'}), 400
        if name_col == partner_col:
            return jsonify({'error': 'Name and partner must be different columns'}), 400

        csv_text = file.read().decode('utf-8-sig')
        groups = create_groups(num_groups, csv_text, name_col, partner_col, has_header, delimiter)
        return jsonify({'groups': groups})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/generate-path', methods=['POST'])
def generate_path():
    data = request.get_json(silent=True) or {}
    if not data or 'pubs' not in data:
        return jsonify({'error': 'missing pubs in list'}), 400

    pubs = data.get('pubs')
    if not isinstance(pubs, list):
        return jsonify({'error': 'pubs must be a list'}), 400

    start = data.get('start') or (pubs[0] if pubs else None)
    if not start:
        return jsonify({'error': 'missing start pub'}), 400
    end = data.get('end') or start

    meet_time = data.get('meet_time')
    start_time = data.get('start_time')
    end_time = data.get('end_time')
    walk_time = data.get('walk_time', 10)

    try:
        walk_time = int(walk_time)
    except (TypeError, ValueError):
        return jsonify({'error': 'walk_time must be an integer'}), 400
    if walk_time < 0:
        return jsonify({'error': 'walk_time cannot be negative'}), 400

    eligible_stops = list(dict.fromkeys(p for p in pubs if p != start and p != end))
    num_stops = data.get('num_stops', len(eligible_stops))
    try:
        num_stops = int(num_stops)
    except (TypeError, ValueError):
        return jsonify({'error': 'num_stops must be an integer'}), 400

    if num_stops < 1:
        return jsonify({'error': 'num_stops must be at least 1'}), 400
    if len(eligible_stops) < num_stops:
        return jsonify({
            'error': f'Need at least {num_stops} eligible stops (excluding start and end), got {len(eligible_stops)}'
        }), 400

    all_pubs = list(dict.fromkeys([start, *eligible_stops, end]))
    invalid_pubs = [p for p in all_pubs if p not in uppsala_nations_coordinates]
    if invalid_pubs:
        return jsonify({'error': f'Cant find pubs {invalid_pubs}'}), 400

    timetable = None
    interval_time = None
    if start_time and end_time:
        interval_time = calculate_stop_interval(start_time, end_time, num_stops, walk_time)
        if interval_time < 1:
            return jsonify({
                'error': 'Time window is too short for the selected number of stops and walk time.'
            }), 400
        timetable = build_time_table_list(start_time, end_time, num_stops, walk_time)

    try:
        # Exclude `end` from the ORS matrix nodes so calculate_shortest_path only
        # visits eligible middle stops before appending `end` at the end.
        ors_pubs = [start, *eligible_stops]
        dist_dict, index_translate = get_ors_walking_distances(ors_pubs)
        paths = calculate_shortest_path(dist_dict, index_translate, start, end)
        paths = [[p[0], *p[1:1 + num_stops], p[-1]] for p in paths]

        return jsonify({
            'start': start,
            'end': end,
            'meet_time': meet_time,
            'start_time': start_time,
            'end_time': end_time,
            'walk_time': walk_time,
            'interval_time': interval_time,
            'num_stops': num_stops,
            'paths': paths,
            'timetable': timetable,
            'total_stops': len(paths[0]) if paths else 0,
        }), 200
    except (ORSError, requests.RequestException) as e:
        return jsonify({'error': f'OpenRouteService API error: {str(e)}'}), 502
    except Exception as e:
        return jsonify({'error': str(e)}), 500