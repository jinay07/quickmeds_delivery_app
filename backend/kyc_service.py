import os
from dotenv import load_dotenv
load_dotenv()  # Loads CLOUDINARY_* and any other vars from .env file
from fastapi import FastAPI, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from deepface import DeepFace
from pyzbar.pyzbar import decode
from PIL import Image
import io
import fitz  # PyMuPDF for handling PDFs
import cv2
import numpy as np
from thefuzz import fuzz
from typing import Optional
import re
from datetime import datetime
import firebase_admin
from firebase_admin import credentials, messaging
from pydantic import BaseModel
import cloudinary
import cloudinary.uploader

# ── Cloudinary Configuration ─────────────────────────────────────────────────
# Set these environment variables before running:
#   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
cloudinary.config(
    cloud_name=os.environ.get("CLOUDINARY_CLOUD_NAME", ""),
    api_key=os.environ.get("CLOUDINARY_API_KEY", ""),
    api_secret=os.environ.get("CLOUDINARY_API_SECRET", ""),
    secure=True
)

app = FastAPI(title="GeoSense KYC Backend")

# Initialize Firebase Admin (Requires service account in production)
try:
    firebase_admin.initialize_app()
    print('Firebase Admin initialized.')
except Exception as e:
    print('Firebase Admin initialization failed. Ensure credentials are provided in production.')

# Allow CORS for local Expo development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from typing import Optional

@app.post("/api/kyc/extract-qr")
async def extract_qr(file: UploadFile, enteredName: Optional[str] = Form(None), enteredDOB: Optional[str] = Form(None)):
    try:
        contents = await file.read()
        
        # Check if it's a PDF
        decoded_objects = []
        if file.filename.lower().endswith('.pdf'):
            pdf_document = fitz.open(stream=contents, filetype="pdf")
            page = pdf_document.load_page(0)
            
            # Try multiple zoom levels because dense QR codes need perfect resolution
            for zoom in [3, 2, 4, 1.5]:
                pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
                img_data = pix.tobytes("png")
                img = Image.open(io.BytesIO(img_data))
                
                # Try original color
                decoded_objects = decode(img)
                if decoded_objects:
                    break
                    
                # Try grayscale
                img_gray = img.convert('L')
                decoded_objects = decode(img_gray)
                if decoded_objects:
                    break
        else:
            image = Image.open(io.BytesIO(contents))
            decoded_objects = decode(image)
            if not decoded_objects:
                decoded_objects = decode(image.convert('L'))
                
        # Fallback to OpenCV QRCodeDetector if pyzbar fails
        if not decoded_objects:
            detector = cv2.QRCodeDetector()
            # Convert PIL image to cv2 format (BGR)
            if 'img' in locals():
                target_img = img
            else:
                target_img = image
            open_cv_image = np.array(target_img.convert('RGB')) 
            open_cv_image = open_cv_image[:, :, ::-1].copy() 
            data, bbox, _ = detector.detectAndDecode(open_cv_image)
            if data:
                class MockQR:
                    pass
                m = MockQR()
                m.data = data.encode('utf-8')
                decoded_objects = [m]
        
        if not decoded_objects:
            print("\n[ERROR] No QR code detected in the uploaded image.\n")
            return {
                "success": False, 
                "error": "Secure Aadhaar QR Code not detected. Please upload a clearer Aadhaar image."
            }
            
        qr_data = decoded_objects[0].data  # raw bytes from scanner
        
        # For display/debug only — safe preview of raw data
        qr_text_preview = qr_data[:80].decode('utf-8', errors='replace')
        print(f"  [DEBUG] Raw QR bytes length: {len(qr_data)}, Preview: '{qr_text_preview}'")
        
        extracted_name = ""
        extracted_dob = ""
        extracted_gender = ""
        
        import zlib
        try:
            qr_as_str = qr_data.decode('ascii', errors='ignore').strip()
            print(f"  [DEBUG] Full QR string length: {len(qr_as_str)}, isdigit: {qr_as_str.isdigit()}")
            
            if qr_as_str.isdigit():
                big_int = int(qr_as_str)
                bytes_array = big_int.to_bytes(5000, 'big').lstrip(b'\x00')
                
                # Decompress - try gzip first (16+MAX_WBITS), then raw zlib
                try:
                    decompressed = zlib.decompress(bytes_array, 16 + zlib.MAX_WBITS)
                except Exception:
                    decompressed = zlib.decompress(bytes_array)
                
                # Split on 0xFF delimiter and decode each field
                fields = decompressed.split(b'\xff')
                fields = [f.decode('ISO-8859-1', errors='ignore').strip() for f in fields]
                
                print(f"  [DEBUG] Decompressed length: {len(decompressed)}, fields count: {len(fields)}")
                print(f"  [DEBUG] Fields: {fields[:10]}")
                
                version = fields[0] if fields else ""
                
                # Field layout:
                # V1/V2: [email_mobile_status, referenceid, name, dob, gender, careof, district, ...]
                # V3:    [version=V3, email_mobile_status, referenceid, name, dob, gender, careof, ...]
                if version.startswith('V'):
                    # V2 / V3 format — version is first field
                    extracted_name   = fields[3] if len(fields) > 3 else ""
                    extracted_dob    = fields[4] if len(fields) > 4 else ""
                    extracted_gender = fields[5] if len(fields) > 5 else ""
                else:
                    # V1 format — no version prefix
                    extracted_name   = fields[2] if len(fields) > 2 else ""
                    extracted_dob    = fields[3] if len(fields) > 3 else ""
                    extracted_gender = fields[4] if len(fields) > 4 else ""
            elif b'PrintLetterBarcodeData' in qr_data:
                from pyaadhaar.decode import AadhaarOldQr
                obj = AadhaarOldQr(qr_as_str)
                data_dict = obj.decodeddata()
                extracted_name   = data_dict.get("name", "")
                extracted_dob    = data_dict.get("dob", "")
                extracted_gender = data_dict.get("gender", "")
            else:
                extracted_name = "QR format unrecognised"
        except Exception as e:
            print(f"  [WARN] QR decode failed: {e}")
            extracted_name = "Unable to decode QR data"
        
        # ── Fuzzy Name Matching ──────────────────────────────────────────────
        name_score = 0
        name_match = False
        NAME_THRESHOLD = 85
        
        if enteredName and extracted_name and extracted_name not in ("Unable to decode QR data", "QR format unrecognised"):
            name_score = fuzz.token_sort_ratio(enteredName.lower(), extracted_name.lower())
            name_match = name_score >= NAME_THRESHOLD

        # ── DOB Matching ─────────────────────────────────────────────────────
        def parse_dob(dob_str: str):
            """Return (datetime|None, is_year_only: bool)"""
            s = dob_str.strip()
            # Year-only: exactly 4 digits
            if re.match(r'^\d{4}$', s):
                return int(s), True
            # Try common formats
            for fmt in ('%d-%m-%Y', '%d/%m/%Y', '%Y-%m-%d', '%d-%m-%y', '%m/%d/%Y'):
                try:
                    return datetime.strptime(s, fmt), False
                except ValueError:
                    pass
            return None, False

        dob_match = None
        dob_result_str = "Not checked"
        if enteredDOB and extracted_dob:
            aadhaar_parsed, aadhaar_year_only = parse_dob(extracted_dob)
            user_parsed,    user_year_only    = parse_dob(enteredDOB)
            
            if aadhaar_parsed is not None and user_parsed is not None:
                if aadhaar_year_only:
                    # Aadhaar has year only → compare year from user's full date
                    user_year = user_parsed if user_year_only else user_parsed.year
                    dob_match = (aadhaar_parsed == user_year)
                    dob_result_str = f"Year-only match: {aadhaar_parsed} vs {user_year} → {'MATCHED' if dob_match else 'MISMATCH'}"
                elif user_year_only:
                    # Shouldn't happen (user always enters full date) but handle anyway
                    aadhaar_year = aadhaar_parsed.year
                    dob_match = (aadhaar_year == user_parsed)
                    dob_result_str = f"Year-only user: {aadhaar_year} vs {user_parsed} → {'MATCHED' if dob_match else 'MISMATCH'}"
                else:
                    dob_match = (aadhaar_parsed.date() == user_parsed.date())
                    dob_result_str = f"{aadhaar_parsed.strftime('%d/%m/%Y')} vs {user_parsed.strftime('%d/%m/%Y')} → {'MATCHED' if dob_match else 'MISMATCH'}"
            else:
                dob_result_str = f"Could not parse: Aadhaar='{extracted_dob}', Entered='{enteredDOB}'"

        print("\n=== Aadhaar QR Extraction & Comparison ===")
        print("[ EXTRACTED QR DETAILS ]")
        print(f"Name:   '{extracted_name}'")
        print(f"DOB:    '{extracted_dob}'")
        print(f"Gender: '{extracted_gender}'")
        if enteredName or enteredDOB:
            print("------------------------------------------")
            print("[ INPUT FIELD DETAILS ]")
            if enteredName: print(f"Entered Name: '{enteredName}'")
            if enteredDOB:  print(f"Entered DOB:  '{enteredDOB}'")
            print("------------------------------------------")
            print("[ COMPARISON RESULT ]")
            if enteredName:
                print(f"Name Fuzzy Score: {name_score}% (threshold {NAME_THRESHOLD}%) → {'MATCHED' if name_match else 'MISMATCH'}")
            if enteredDOB:
                print(f"DOB: {dob_result_str}")
        print("==========================================\n")
        
        return {
            "success": True,
            "message": "Aadhaar Secure QR Code detected and decoded successfully.",
            "data": {
                "name": extracted_name,
                "dob": extracted_dob,
                "gender": extracted_gender,
                "name_match": name_match,
                "name_score": name_score,
                "dob_match": dob_match,
            }
        }
    except Exception as e:
        print(f"\n[ERROR] QR Extraction failed: {str(e)}\n")
        return {"success": False, "error": str(e)}

@app.post("/api/kyc/verify-face")
async def verify_face(aadhaar_photo: UploadFile, live_selfie: UploadFile):
    try:
        aadhaar_contents = await aadhaar_photo.read()
        selfie_contents = await live_selfie.read()
        
        # Convert Aadhaar PDF to image if necessary
        if aadhaar_photo.filename.lower().endswith('.pdf'):
            pdf_document = fitz.open(stream=aadhaar_contents, filetype="pdf")
            page = pdf_document.load_page(0)
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
            aadhaar_contents = pix.tobytes("jpg")
            
        # DeepFace needs file paths, so we write to temp files
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp_aadhaar:
            tmp_aadhaar.write(aadhaar_contents)
            aadhaar_path = tmp_aadhaar.name
            
        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp_selfie:
            tmp_selfie.write(selfie_contents)
            selfie_path = tmp_selfie.name
            
        # Verify using DeepFace
        result = DeepFace.verify(
            img1_path=aadhaar_path, 
            img2_path=selfie_path,
            model_name="Facenet", # More lightweight and robust model, triggers fresh download
            enforce_detection=False # Don't throw error if face not fully detected
        )
        
        # Cleanup
        os.unlink(aadhaar_path)
        os.unlink(selfie_path)
        
        # We use a custom, more lenient threshold (0.55) instead of the default (0.40)
        # because Aadhaar photos are often years old, blurry, and taken in different lighting.
        # Facenet with cosine distance usually uses 0.40 for strict match, but up to 0.60 can still 
        # represent the same person with large age gaps/quality differences.
        distance = result["distance"]
        is_match = distance <= 0.55
        
        # Scale similarity so 0.55 distance roughly equals ~60-70% similarity for the UI
        # distance 0.00 -> 100%, distance 0.55 -> ~65%
        similarity = (1.0 - (distance / 1.5)) * 100
        
        print("\n=== Face Verification ===")
        print(f"Match Success: {is_match} (Distance: {distance:.4f})")
        print(f"Similarity Score: {similarity:.2f}%")
        print("=========================\n")
        
        return {
            "success": is_match,
            "similarity": similarity
        }
    except Exception as e:
        error_msg = str(e)
        if "img1_path" in error_msg:
            error_msg = "Failed to process Aadhaar image. Please ensure the document is clear and contains a visible face."
        elif "img2_path" in error_msg:
            error_msg = "Failed to process Selfie image. Please ensure your face is clearly visible."
        
        print(f"\n[ERROR] Face Verification failed: {error_msg}\n")
        return {"success": False, "error": error_msg}

# ── Push Notifications ──────────────────────────────────────────────────
class PushMessage(BaseModel):
    token: str
    title: str
    body: str
    data: Optional[dict] = {}

class TopicMessage(BaseModel):
    topic: str
    title: str
    body: str
    data: Optional[dict] = {}

@app.post("/api/send-push")
async def send_push(req: PushMessage):
    try:
        if not req.token:
            return {"success": False, "error": "FCM token is required"}
            
        message = messaging.Message(
            notification=messaging.Notification(
                title=req.title,
                body=req.body
            ),
            data=req.data or {},
            token=req.token
        )
        
        response = messaging.send(message)
        return {"success": True, "messageId": response}
    except Exception as e:
        print('Error sending message:', str(e))
        return {"success": False, "error": str(e)}

@app.post("/api/send-topic")
async def send_topic(req: TopicMessage):
    try:
        if not req.topic:
            return {"success": False, "error": "Topic is required"}
            
        message = messaging.Message(
            notification=messaging.Notification(
                title=req.title,
                body=req.body
            ),
            data=req.data or {},
            topic=req.topic
        )
        
        response = messaging.send(message)
        return {"success": True, "messageId": response}
    except Exception as e:
        print('Error sending topic message:', str(e))
        return {"success": False, "error": str(e)}


# ── Image Upload via Cloudinary ──────────────────────────────────────────────
@app.post("/api/upload-image")
async def upload_image(file: UploadFile, folder: Optional[str] = Form("delivery_kyc")):
    """
    Accepts an image file, uploads it to Cloudinary, and returns a secure URL.
    This is used by the delivery partner registration flow to store KYC documents
    without requiring Firebase Storage (which needs a paid Blaze plan).
    """
    try:
        if not cloudinary.config().cloud_name:
            raise HTTPException(status_code=500, detail="Cloudinary is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables.")

        contents = await file.read()

        # Upload to Cloudinary using the raw bytes
        result = cloudinary.uploader.upload(
            contents,
            folder=folder,
            resource_type="image",
            format="jpg",
            quality="auto:good",  # Auto-compress without visible quality loss
        )

        secure_url = result.get("secure_url")
        public_id = result.get("public_id")
        print(f"[Cloudinary] Uploaded: {public_id} → {secure_url}")

        return {"success": True, "url": secure_url, "public_id": public_id}

    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR] Cloudinary upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Image upload failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
