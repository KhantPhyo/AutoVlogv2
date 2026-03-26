# AutoVlogv2 🎬✨

The ultimate professional automated video editor. v2 brings cinematic audio mastering, live video previews, and high-intensity visual effects to your automated workflow.

## 🚀 New in v2.0
- **Live Video Previews**: Click any scene thumbnail to play it with audio before rendering.
- **Cinematic Audio Suite**:
  - **Global BGM**: Upload and mix background music with automatic looping and volume control.
  - **Per-Scene SFX**: Add Click, Shutter, Whoosh, or Pop sound effects to transitions.
- **Advanced Subtitle Styling**: 
  - Change Font Size and Colors.
  - 5 Animation Styles: **Slide Up**, **Glow Jitter**, Fade, Pop, and Bounce.
- **Enhanced Transitions**: Added **Shutter Dip** and **Sunlight Bloom**.
- **Universal Compatibility**: Fixed encoding for instant playback on all devices (YUV420p + FastStart).

---

## 🛠 Prerequisites
1. **Python 3.10+**
2. **FFmpeg** (For video processing)
3. **ImageMagick** (For text/subtitle rendering)

---

## 🚀 Installation Guide

### 🍎 macOS
1. **Install Dependencies**:
   ```bash
   brew install ffmpeg imagemagick
   ```
2. **Clone & Setup**:
   ```bash
   git clone https://github.com/KhantPhyo/AutoVlogv2.git
   cd AutoVlogv2
   pip install -r requirements.txt
   ```

### 🪟 Windows
1. **Install Python**: Download from [python.org](https://www.python.org/).
2. **Install FFmpeg**: `winget install ffmpeg`
3. **Install ImageMagick**: 
   - [Download link](https://imagemagick.org/script/download.php#windows).
   - **Check**: "Install legacy utilities (e.g. convert)".
4. **Setup**: `pip install -r requirements.txt`

### 🐧 Linux (Ubuntu/Debian)
1. **Install**: `sudo apt install ffmpeg imagemagick`
2. **Policy Fix**: Change rights to `read|write` in `/etc/ImageMagick-6/policy.xml` for `@*` patterns.
3. **Setup**: `pip install -r requirements.txt`

---

## 🏃 How to Run
1. Rename `config.example.yaml` to `config.yaml`.
2. Add your Gemini API Key in `config.yaml` or the dashboard settings.
3. Place your sound effects in `assets/sfx/` (click.wav, shutter.wav, etc.).
4. Run:
   ```bash
   python app.py
   ```
Open `http://127.0.0.1:5001`.

## 📂 Assets
Ensure you have `.wav` or `.mp3` files in `assets/sfx/` for:
- `click`, `shutter`, `whoosh`, `pop`.

## 📄 License
MIT
