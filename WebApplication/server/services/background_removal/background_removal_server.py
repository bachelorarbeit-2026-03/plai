#!/usr/bin/env python3
"""
Persistent background removal server
Communicates via JSON over stdin/stdout to avoid process spawn overhead
"""
import cv2
import numpy as np
import sys
import json
import base64

def remove_background(image_b64, threshold=240, feather_radius=2):
    """Remove white background from base64 image"""
    # Decode base64 to a numpy array
    img_data = base64.b64decode(image_b64)
    nparr = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_UNCHANGED)

    if img is None:
        raise ValueError("Failed to decode image")

    # Convert to RGBA if needed
    if len(img.shape) == 2 or img.shape[2] == 3:
        if len(img.shape) == 2:
            img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGRA)
        else:
            img = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)

    h, w = img.shape[:2]

    # Create a binary mask: bright pixels (>= threshold) = 255
    gray = cv2.cvtColor(img[:, :, :3], cv2.COLOR_BGR2GRAY)
    _, mask = cv2.threshold(gray, threshold, 255, cv2.THRESH_BINARY)

    # Flood fill from edges to mark background
    flood_mask = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(w):
        cv2.floodFill(mask, flood_mask, (x, 0), 128)
        cv2.floodFill(mask, flood_mask, (x, h - 1), 128)
    for y in range(h):
        cv2.floodFill(mask, flood_mask, (0, y), 128)
        cv2.floodFill(mask, flood_mask, (w - 1, y), 128)

    # Create a foreground mask (128=background, anything else=foreground)
    fg_mask = np.where(mask == 128, 0, 255).astype(np.uint8)

    # Encode step (b): binary mask after flood fill
    _, mask_buf = cv2.imencode('.png', fg_mask)
    mask_b64 = base64.b64encode(mask_buf).decode('utf-8')

    # Inward feathering using distance transform
    if feather_radius > 0:
        dist = cv2.distanceTransform(fg_mask, cv2.DIST_L2, 5)
        fg_mask = (np.clip(dist / feather_radius, 0, 1) * 255).astype(np.uint8)

    # Encode step (c): feathered mask
    _, feather_buf = cv2.imencode('.png', fg_mask)
    feather_b64 = base64.b64encode(feather_buf).decode('utf-8')

    # Apply alpha channel
    img[:, :, 3] = fg_mask

    # Auto-crop to visible bounds
    coords = cv2.findNonZero(fg_mask)
    if coords is not None:
        x, y, w_crop, h_crop = cv2.boundingRect(coords)
        img = img[y:y+h_crop, x:x+w_crop]

    # Encode to PNG base64
    _, buffer = cv2.imencode('.png', img)
    result_b64 = base64.b64encode(buffer).decode('utf-8')

    return result_b64, mask_b64, feather_b64

def main():
    """Main server loop - read JSON commands from stdin, write responses to stdout"""
    print(json.dumps({"status": "ready"}), flush=True)

    while True:
        try:
            # Read command from stdin
            line = sys.stdin.readline()
            if not line:
                break

            command = json.loads(line)

            if command.get("action") == "remove_background":
                image_b64 = command.get("image")
                threshold = command.get("threshold", 240)
                feather = command.get("feather", 2)

                result_b64, mask_b64, feather_b64 = remove_background(image_b64, threshold, feather)

                response = {
                    "status": "success",
                    "image": result_b64,
                    "mask": mask_b64,
                    "feathered": feather_b64
                }
            elif command.get("action") == "ping":
                response = {"status": "pong"}
            else:
                response = {"status": "error", "message": "Unknown action"}

            print(json.dumps(response), flush=True)

        except Exception as e:
            error_response = {
                "status": "error",
                "message": str(e)
            }
            print(json.dumps(error_response), flush=True)

if __name__ == "__main__":
    main()
