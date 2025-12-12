const notes = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B"
];

document.getElementById("startBtn").onclick = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const buffer = new Float32Array(analyser.fftSize);

    function detectPitch() {
        analyser.getFloatTimeDomainData(buffer);
        const frequency = autoCorrelate(buffer, audioCtx.sampleRate);
        
        if (frequency > 0) {
            document.getElementById("freq").textContent = frequency.toFixed(2);
            document.getElementById("note").textContent = frequencyToNote(frequency);
        }

        requestAnimationFrame(detectPitch);
    }

    detectPitch();
};


function autoCorrelate(buf, sampleRate) {
    let SIZE = buf.length;
    let rms = 0;

    for (let i = 0; i < SIZE; i++) {
        const val = buf[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.01) return -1;  // ticho

    let lastCorrelation = 1;
    let bestOffset = -1;
    let bestCorrelation = 0;

    for (let offset = 1; offset < SIZE / 2; offset++) {
        let correlation = 0;

        for (let i = 0; i < SIZE / 2; i++) {
            correlation += Math.abs(buf[i] - buf[i + offset]);
        }
        correlation = 1 - (correlation / (SIZE / 2));

        if (correlation > 0.9 && correlation > lastCorrelation) {
            bestCorrelation = correlation;
            bestOffset = offset;
        }
        lastCorrelation = correlation;
    }

    if (bestOffset > -1) {
        return sampleRate / bestOffset;
    }
    return -1;
}


function frequencyToNote(freq) {
    const noteNum = 12 * Math.log2(freq / 440) + 69;
    const rounded = Math.round(noteNum);
    const noteIndex = rounded % 12;
    const octave = Math.floor(rounded / 12) - 1;

    return notes[noteIndex] + octave;
}
