document.addEventListener('DOMContentLoaded', () => {
    let currentJobId = null;
    let segments = [];
    let bgmPath = null;

    const analyzeForm = document.getElementById('analyze-form');
    const analyzeSection = document.getElementById('analyze-section');
    const timelineSection = document.getElementById('timeline-section');
    const timelineList = document.getElementById('timeline-list');
    const settingsModal = document.getElementById('settings-modal');

    // BGM Upload
    document.getElementById('browse-bgm').onclick = () => document.getElementById('bgm-input').click();
    document.getElementById('bgm-input').onchange = async (e) => {
        if (!e.target.files[0]) return;
        const formData = new FormData();
        formData.append('bgm', e.target.files[0]);
        const res = await fetch('/upload_bgm', { method: 'POST', body: formData });
        const data = await res.json();
        bgmPath = data.bgm_path;
        document.getElementById('bgm-name').textContent = data.bgm_name;
    };

    // Settings
    document.getElementById('open-settings').onclick = () => settingsModal.classList.remove('hidden');
    document.getElementById('close-settings').onclick = () => settingsModal.classList.add('hidden');
    document.getElementById('save-settings').onclick = async () => {
        const key = document.getElementById('api-key-input').value;
        await fetch('/update_config', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ gemini_api_key: key }) });
        alert("Config Saved!"); settingsModal.classList.add('hidden');
    };

    // Analyze
    analyzeForm.onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('analyze-btn');
        btn.textContent = "Analyzing & Generating Pro Previews..."; btn.disabled = true;

        try {
            const res = await fetch('/analyze', { method: 'POST', body: new FormData(analyzeForm) });
            const data = await res.json();
            if (data.job_id) {
                currentJobId = data.job_id;
                segments = data.segments;
                showTimeline(data.segments);
            }
        } catch (err) { alert(err); btn.disabled = false; }
    };

    function showTimeline(segs) {
        analyzeSection.classList.add('hidden');
        timelineSection.classList.remove('hidden');
        
        timelineList.innerHTML = segs.map((s, i) => `
            <div class="segment-card" data-index="${i}">
                <div class="preview-box" id="p-box-${i}">
                    <img src="${s.thumb_url}" class="preview-thumb" id="thumb-${i}">
                    <button class="play-overlay" onclick="togglePlay(${i}, '${s.preview_url}')">▶</button>
                    <div class="time-tag">Scene ${i+1}</div>
                </div>
                
                <div class="subtitle-header">
                    <label>SUBTITLE</label>
                    <button class="btn-save-mini" onclick="this.textContent='✅ Saved'">Save</button>
                </div>
                <textarea class="segment-text">${s.text}</textarea>

                <div class="style-controls">
                    <div class="input-row">
                        <label>Size</label><input type="number" class="font-size" value="60">
                        <label>Color</label><input type="color" class="font-color" value="#ffffff">
                    </div>
                    <div class="input-row">
                        <label>Anim</label>
                        <select class="text-anim">
                            <option value="fade">Fade Smooth</option>
                            <option value="pop">Pop Energetic</option>
                            <option value="bounce">Bounce Fun</option>
                            <option value="slide_up">Slide Up</option>
                            <option value="jitter">Glow Jitter</option>
                        </select>
                    </div>
                </div>
                
                <div class="field-grid">
                    <div>
                        <label>Filter</label>
                        <select class="filter-select">
                            <option value="none">Original</option>
                            <option value="chromatic">Chromatic</option>
                            <option value="glitch">Glitch</option>
                            <option value="golden_hour">Golden Hour</option>
                            <option value="cyberpunk">Cyberpunk</option>
                            <option value="deep_noir">Noir</option>
                            <option value="retro_vhs">Retro VHS</option>
                            <option value="emerald_lake">Emerald</option>
                        </select>
                    </div>
                    <div>
                        <label>SFX</label>
                        <select class="sfx-select">
                            <option value="none">None</option>
                            <option value="click">Click</option>
                            <option value="shutter">Shutter</option>
                            <option value="whoosh">Whoosh</option>
                            <option value="pop">Pop</option>
                        </select>
                    </div>
                </div>
                
                <label>Next Transition</label>
                <select class="trans-select">
                    <option value="flash">White Flash</option>
                    <option value="sunlight">Sunlight</option>
                    <option value="shutter">Shutter Dip</option>
                    <option value="swap">Swap Pulse</option>
                    <option value="none">Cut</option>
                </select>
            </div>
        `).join('');
    }

    window.togglePlay = (idx, url) => {
        const box = document.getElementById(`p-box-${idx}`);
        const existingVideo = box.querySelector('video');
        if (existingVideo) {
            existingVideo.paused ? existingVideo.play() : existingVideo.pause();
        } else {
            const video = document.createElement('video');
            video.src = url; video.className = 'preview-video'; video.autoplay = true;
            video.onended = () => { video.remove(); document.getElementById(`thumb-${idx}`).style.display = 'block'; };
            document.getElementById(`thumb-${idx}`).style.display = 'none';
            box.appendChild(video);
        }
    };

    document.getElementById('global-filter').onchange = (e) => {
        if (e.target.value) document.querySelectorAll('.filter-select').forEach(sel => sel.value = e.target.value);
    };

    document.getElementById('randomize-all').onclick = () => {
        const filters = ["none", "chromatic", "glitch", "golden_hour", "cyberpunk", "deep_noir", "retro_vhs", "emerald_lake"];
        const anims = ["fade", "pop", "bounce", "slide_up", "jitter"];
        const transitions = ["flash", "sunlight", "shutter", "swap", "none"];
        const sfx = ["click", "shutter", "whoosh", "pop", "none"];
        const colors = ["#ffffff", "#00f5d4", "#9d4edd", "#ffeead", "#ff0054", "#3a86ff"];

        document.querySelectorAll('.segment-card').forEach(card => {
            card.querySelector('.filter-select').value = filters[Math.floor(Math.random() * filters.length)];
            card.querySelector('.text-anim').value = anims[Math.floor(Math.random() * anims.length)];
            card.querySelector('.trans-select').value = transitions[Math.floor(Math.random() * transitions.length)];
            card.querySelector('.sfx-select').value = sfx[Math.floor(Math.random() * sfx.length)];
            card.querySelector('.font-color').value = colors[Math.floor(Math.random() * colors.length)];
        });
    };

    document.getElementById('start-render').onclick = async () => {
        const timelineData = segments.map((s, i) => {
            const card = document.querySelector(`.segment-card[data-index="${i}"]`);
            return { 
                start: s.start, end: s.end, text: card.querySelector('.segment-text').value,
                font_size: card.querySelector('.font-size').value,
                color: card.querySelector('.font-color').value,
                text_anim: card.querySelector('.text-anim').value,
                filter: card.querySelector('.filter-select').value, 
                sfx: card.querySelector('.sfx-select').value,
                transition: card.querySelector('.trans-select').value 
            };
        });

        timelineSection.classList.add('hidden');
        document.getElementById('progress-container').classList.remove('hidden');

        await fetch('/render', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ 
                job_id: currentJobId, 
                timeline: timelineData,
                bgm_path: bgmPath,
                bgm_volume: document.getElementById('bgm-volume').value
            })
        });
        pollStatus(currentJobId);
    };

    function pollStatus(jobId) {
        const interval = setInterval(async () => {
            const res = await fetch(`/status/${jobId}`);
            const data = await res.json();
            document.getElementById('job-status').textContent = data.status;
            document.getElementById('progress-fill').style.width = data.progress + "%";
            if (data.completed) {
                clearInterval(interval);
                document.getElementById('progress-container').classList.add('hidden');
                document.getElementById('result-container').classList.remove('hidden');
                document.getElementById('download-link').href = data.output_url;
            } else if (data.error) { clearInterval(interval); alert("Error: " + data.status); location.reload(); }
        }, 1000);
    }
    
    document.getElementById('drop-zone').onclick = () => document.getElementById('video-input').click();
    document.getElementById('video-input').onchange = (e) => {
        if(e.target.files[0]) document.getElementById('file-info').textContent = e.target.files[0].name;
    };
});
