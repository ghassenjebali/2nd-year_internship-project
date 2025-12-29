from flask import Blueprint, request, jsonify
import os

# ✅ Define blueprint first
documents_bp = Blueprint("documents", __name__)

# ✅ Route for uploading a document
@documents_bp.route("/upload", methods=["POST"])
def upload_document():
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    # Save uploaded file inside "uploads" directory
    upload_folder = os.path.join(os.path.dirname(__file__), "../../uploads")
    os.makedirs(upload_folder, exist_ok=True)

    file_path = os.path.join(upload_folder, file.filename)
    file.save(file_path)

    return jsonify({"message": f"File '{file.filename}' uploaded successfully!", "path": file_path}), 200


# ✅ Route for processing + embedding document (placeholder for now)
@documents_bp.route("/process-and-embed", methods=["POST"])
def process_and_embed_document():
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    # Save temporarily
    upload_folder = os.path.join(os.path.dirname(__file__), "../../uploads")
    os.makedirs(upload_folder, exist_ok=True)

    file_path = os.path.join(upload_folder, file.filename)
    file.save(file_path)

    # TODO: Add embedding logic here later
    return jsonify({"message": f"File '{file.filename}' processed and embedded successfully!", "path": file_path}), 200
