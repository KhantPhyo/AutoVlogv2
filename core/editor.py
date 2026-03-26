import os
import random
import subprocess
import cv2
import base64
import re
import numpy as np
from moviepy.config import change_settings

# --- ImageMagick ---
def configure_imagemagick():
    paths = ["/opt/homebrew/bin/magick", "/usr/local/bin/magick", "/usr/bin/magick"]
    for path in paths:
        if os.path.exists(path):
            change_settings({"IMAGEMAGICK_BINARY": path})
            return path
    return None

magick_path = configure_imagemagick()
def get_absolute_font_path():
    potential_paths = ["/System/Library/Fonts/Supplemental/Thonburi.ttc", "/Library/Fonts/Arial.ttf"]
    for path in potential_paths:
        if os.path.exists(path): return path
    return "Arial"

ABSOLUTE_FONT_PATH = get_absolute_font_path()

from moviepy.editor import VideoFileClip, concatenate_videoclips, ColorClip, AudioFileClip, CompositeAudioClip, TextClip, CompositeVideoClip, vfx, afx
from moviepy.video.fx.all import fadeout
from .audio import detect_speech_regions
from .effects import (
    apply_chromatic_aberration, apply_exposure_spike, apply_glitch, 
    apply_golden_hour, apply_cyberpunk, apply_deep_noir, apply_retro_vhs, apply_emerald_lake
)
from .ai import GeminiAIEngine

EFFECTS_MAP = {
    "chromatic": apply_chromatic_aberration, "glitch": apply_glitch, 
    "golden_hour": apply_golden_hour, "cyberpunk": apply_cyberpunk, 
    "deep_noir": apply_deep_noir, "retro_vhs": apply_retro_vhs, 
    "emerald_lake": apply_emerald_lake, "none": lambda x: x
}

def burn_subtitle_to_clip(clip, text, style={}):
    if not text or text == "...": return clip
    try:
        font_size = int(style.get('size', 60))
        color = style.get('color', 'white')
        anim = style.get('animation', 'fade')
        txt = TextClip(text, font=ABSOLUTE_FONT_PATH, fontsize=font_size, color=color,
                       stroke_color='black', stroke_width=2, method='caption', 
                       size=(clip.w * 0.8, None))
        pos_y = 0.85 * clip.h
        txt = txt.set_duration(clip.duration).set_position(('center', pos_y))
        if anim == "fade": txt = txt.crossfadein(0.2).crossfadeout(0.2)
        elif anim == "pop": txt = txt.set_position(lambda t: ('center', pos_y - (20 if t < 0.15 else 0)))
        elif anim == "bounce": txt = txt.set_position(lambda t: ('center', pos_y + (10 * abs(np.sin(t*6)))))
        elif anim == "slide_up": txt = txt.set_position(lambda t: ('center', pos_y + max(0, 50 - t*300)))
        elif anim == "jitter": txt = txt.set_position(lambda t: ('center', pos_y + (random.randint(-2,2))))
        return CompositeVideoClip([clip, txt])
    except Exception as e:
        print(f"Subtitle Error: {e}"); return clip

class VlogEditor:
    def __init__(self, config, model_name=None):
        self.config = config
        model = model_name or config.get('default_model', 'gemini-2.5-flash-lite')
        self.ai = GeminiAIEngine(config['gemini_api_key'], model_name=model)

    def analyze(self, input_path, job_id, enable_subtitles=True):
        regions = detect_speech_regions(input_path, threshold=self.config.get('silence_threshold', -35))
        if not regions: return []
        video = VideoFileClip(input_path)
        texts = []
        if enable_subtitles:
            from moviepy.editor import concatenate_audioclips
            speaking_audio = [video.subclip(s, e).audio for s, e in regions]
            combined_audio = concatenate_audioclips(speaking_audio)
            temp_wav = f"temp_analyze_{job_id}.wav"
            combined_audio.write_audiofile(temp_wav, logger=None)
            texts = self.ai.transcribe_to_list(temp_wav, len(regions))
            if os.path.exists(temp_wav): os.remove(temp_wav)
        else: texts = [""] * len(regions)

        preview_dir = os.path.join('static', 'previews', job_id)
        os.makedirs(preview_dir, exist_ok=True)
        analyzed_data = []
        for i, (start, end) in enumerate(regions):
            vid_name, img_name = f"vid_{i}.mp4", f"img_{i}.jpg"
            sub = video.subclip(start, end).resize(height=360)
            sub.write_videofile(os.path.join(preview_dir, vid_name), fps=15, codec="libx264", audio_codec="aac", logger=None)
            frame = video.get_frame(start + (end-start)/2)
            cv2.imwrite(os.path.join(preview_dir, img_name), cv2.cvtColor(frame, cv2.COLOR_RGB2BGR))
            analyzed_data.append({
                "id": i, "start": round(start, 2), "end": round(end, 2), "text": texts[i] if i < len(texts) else "...",
                "preview_url": f"/static/previews/{job_id}/{vid_name}", "thumb_url": f"/static/previews/{job_id}/{img_name}"
            })
        video.close(); return analyzed_data

    def edit(self, input_path, output_path, timeline_data, bgm_path=None, bgm_volume=0.2, progress_callback=None):
        video = VideoFileClip(input_path)
        final_clips = []
        sfx_clips = []
        current_time = 0.0
        total = len(timeline_data)

        for i, seg in enumerate(timeline_data):
            if progress_callback: progress_callback(f"Merging Scene {i+1}/{total}...", int(i/total*80))
            clip = video.subclip(seg['start'], seg['end'])
            filter_name = seg.get('filter', 'none')
            if filter_name in EFFECTS_MAP: clip = clip.fl_image(EFFECTS_MAP[filter_name])
            
            style = {'size': seg.get('font_size', 60), 'color': seg.get('color', 'white'), 'animation': seg.get('text_anim', 'fade')}
            clip = burn_subtitle_to_clip(clip, seg.get('text', ''), style)
            final_clips.append(clip)
            
            # Update cut point for next SFX/Transition
            cut_p = current_time + clip.duration

            # --- Transitions & SFX Placement ---
            if i < len(timeline_data) - 1:
                t_dur = 0.25
                trans_type = seg.get('transition', 'flash')
                if trans_type == 'shutter':
                    trans = ColorClip(size=video.size, color=(0,0,0)).set_start(cut_p - 0.12).set_duration(t_dur).crossfadein(0.1).crossfadeout(0.1)
                    final_clips.append(trans)
                elif trans_type in ['sunlight', 'flash']:
                    color = (255,220,150) if trans_type == 'sunlight' else (255,255,255)
                    trans = ColorClip(size=video.size, color=color).set_opacity(0.8).set_start(cut_p - 0.12).set_duration(t_dur).crossfadeout(t_dur)
                    final_clips.append(trans)

                # --- Per-Scene SFX (Triggered at Transition) ---
                sfx_type = seg.get('sfx', 'none')
                if sfx_type != 'none':
                    # Support both .wav and .mp3
                    sfx_file = None
                    for ext in ['.wav', '.mp3']:
                        path = f"assets/sfx/{sfx_type}{ext}"
                        if os.path.exists(path):
                            sfx_file = path
                            break
                    
                    if sfx_file:
                        # Place SFX exactly at the cut point
                        sfx = AudioFileClip(sfx_file).set_start(cut_p - 0.05).volumex(0.8)
                        sfx_clips.append(sfx)

            current_time += clip.duration

        result_video = concatenate_videoclips(final_clips, method="compose")
        
        # --- Audio Mastering ---
        audio_layers = [result_video.audio]
        
        # Add SFX layers
        for sfx in sfx_clips:
            audio_layers.append(sfx)
        
        # Add BGM layer
        if bgm_path and os.path.exists(bgm_path):
            bgm = AudioFileClip(bgm_path).volumex(float(bgm_volume))
            bgm = afx.audio_loop(bgm, duration=result_video.duration)
            audio_layers.append(bgm)
            
        final_audio = CompositeAudioClip(audio_layers)
        result_video = result_video.set_audio(final_audio)

        result_video.write_videofile(
            output_path, 
            fps=30, 
            codec="libx264", 
            audio_codec="aac", 
            bitrate="8000k", 
            ffmpeg_params=["-pix_fmt", "yuv420p", "-movflags", "+faststart"],
            threads=4,
            logger=None
        )
        video.close(); result_video.close(); return output_path
