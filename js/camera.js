/**
 * Camera capture helper using getUserMedia with file-input and desktop test-snapshot fallbacks.
 */

(function () {
class CameraController {
  constructor(videoEl, canvasEl) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.stream = null;
    this.facingMode = "user";
  }

  async start(facingMode = this.facingMode) {
    this.stop();
    this.facingMode = facingMode;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Camera API unavailable in this browser context.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: this.facingMode },
        width: { ideal: 960 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    this.stream = stream;
    this.videoEl.srcObject = stream;
    await this.videoEl.play();
    return true;
  }

  async toggleFacingMode() {
    const next = this.facingMode === "user" ? "environment" : "user";
    return this.start(next);
  }

  stop() {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
  }

  captureFrame(maxDim = 640, quality = 0.8) {
    const vw = this.videoEl.videoWidth || 640;
    const vh = this.videoEl.videoHeight || 480;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const w = Math.round(vw * scale);
    const h = Math.round(vh * scale);

    this.canvasEl.width = w;
    this.canvasEl.height = h;
    const ctx = this.canvasEl.getContext("2d");

    if (this.facingMode === "user") {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(this.videoEl, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(this.videoEl, 0, 0, w, h);
    }
    return this.canvasEl.toDataURL("image/jpeg", quality);
  }

  async resizeImageFile(file, maxDim = 640, quality = 0.8) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid image file"));
      el.src = dataUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    this.canvasEl.width = w;
    this.canvasEl.height = h;
    const ctx = this.canvasEl.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    return this.canvasEl.toDataURL("image/jpeg", quality);
  }

  createDemoSnapshot(driverName, company) {
    const w = 480;
    const h = 360;
    this.canvasEl.width = w;
    this.canvasEl.height = h;
    const ctx = this.canvasEl.getContext("2d");

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(w / 2, 130, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(w / 2, 265, 95, 70, 0, Math.PI, 0, false);
    ctx.fill();

    ctx.fillStyle = "#ff4f00";
    ctx.fillRect(0, h - 64, w, 64);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(driverName || "Test Driver", w / 2, h - 34);
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(
      `${company || "Test Company"} • ${new Date().toLocaleTimeString()}`,
      w / 2,
      h - 14
    );
    return this.canvasEl.toDataURL("image/jpeg", 0.85);
  }
}

window.DriverApp = window.DriverApp || {};
window.DriverApp.CameraController = CameraController;
})();
