from flask import Flask, request, send_file, jsonify
import torch
from PIL import Image
import os
import numpy as np
from model import Generator  # asumsi Anda punya class Generator yang sesuai dengan model CycleGAN
from flask_cors import CORS
import mysql.connector
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Inisialisasi model
model = Generator()
model.load_state_dict(torch.load('latest_net_G_Anew.pth', map_location=torch.device('cpu')))
model.eval()

OUTPUT_SIZE = (2592, 1944)

# Transformasi input tanpa torchvision
def transform(image):
    image = image.resize((512, 512))
    image_array = np.asarray(image, dtype=np.float32) / 255.0
    image_tensor = torch.from_numpy(image_array).permute(2, 0, 1)
    return (image_tensor - 0.5) / 0.5

# Fungsi untuk reverse transform hasil ke gambar
def tensor_to_image(tensor, target_size=None):
    image = tensor.detach().cpu().squeeze(0)
    image = (image * 0.5 + 0.5) * 255  # dari [-1,1] ke [0,255]
    output_image = Image.fromarray(image.permute(1, 2, 0).byte().numpy())
    if target_size is not None:
        output_image = output_image.resize(target_size, Image.BICUBIC)
    return output_image

# Koneksi ke database MySQL
def get_db_connection():
    conn = mysql.connector.connect(
        host='127.0.0.1',
        port=3306,
        user='root',
        password='',
        database='sawahpakwar',
        autocommit=True,               # pastikan auto commit ON
        connection_timeout=10,         # batas waktu koneksi 10 detik
        pool_name="mypool",            # gunakan connection pool
        pool_size=5                    # batasi jumlah thread koneksi
    )
    try:
        conn.ping(reconnect=True, attempts=3, delay=2)  # auto-reconnect
    except Exception as e:
        print("Ping failed, reconnecting...", e)
    return conn


@app.route('/predict', methods=['POST'])
def predict():
    print("=== PREDICT CALLED ===")
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image uploaded'}), 400

        file = request.files['image']
        print("FILE RECEIVED:", file.filename)
        filename = secure_filename(file.filename)
        rgb_path = os.path.join("temp", "RGB", filename)

        file.save(rgb_path)

        input_image = Image.open(rgb_path).convert('RGB')
        input_tensor = transform(input_image).unsqueeze(0)

        with torch.no_grad():
            output_tensor = model(input_tensor)

        output_image = tensor_to_image(output_tensor, OUTPUT_SIZE)
        ndvi_filename = f"ndvi_{filename}"
        ndvi_path = os.path.join("temp", "NDVI", ndvi_filename)
        output_image.save(ndvi_path)

        return send_file(ndvi_path, mimetype='image/jpeg')
    except Exception as e:
        print('ERROR in /predict:', e)
        return jsonify({'error': str(e)}), 500

    

@app.route('/upload', methods=['POST'])
def upload():
    try:
        data = request.json

        # Ambil data dari JSON
        original_image = data.get('originalImage')
        converted_image = data.get('convertedImage')
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        upload_date = data.get('uploadDate')
        health_status = data.get('healthStatus')
        original_file_name = data.get('originalFileName')
        converted_file_name = data.get('convertedFileName')

        print('RECEIVED:', data)  # ← log semua data

        # Validasi data
        if not all([original_image, converted_image, original_file_name, converted_file_name,
                    latitude, longitude, upload_date, health_status]):
            return jsonify({'error': 'Incomplete data'}), 400

        # Simpan ke database
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SHOW VARIABLES LIKE 'max_allowed_packet'")
        print("MAX PACKET:", cursor.fetchall())

        query = '''
            INSERT INTO farmland (
                originalImage, convertedImage,
                originalFileName, convertedFileName,
                latitude, longitude, uploadDate, healthStatus
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        '''
        print("Original image size:", len(original_image))
        print("Converted image size:", len(converted_image))

        cursor.execute(query, (
            original_image, converted_image,
            original_file_name, converted_file_name,
            latitude, longitude, upload_date, health_status
        ))
        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({'message': 'Data uploaded successfully'}), 201

    except Exception as e:
        print('UPLOAD ERROR:', str(e))  # ← tampilkan error ke terminal
        return jsonify({'error': str(e)}), 500

@app.route('/farmlands', methods=['GET'])
def get_farmlands():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT * FROM farmland")
        farmlands = cursor.fetchall()

        cursor.close()
        conn.close()

        return jsonify(farmlands)

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    
@app.route('/')
def index():
    return 'CycleGAN NDVI Backend is Running!', 200

if __name__ == '__main__':
    os.makedirs('temp/RGB', exist_ok=True)
    os.makedirs('temp/NDVI', exist_ok=True)
    app.run(host='0.0.0.0', port=5000, debug=True)
