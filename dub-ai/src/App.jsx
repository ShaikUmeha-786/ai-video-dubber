import React, { useState, useEffect, useRef } from "react";
import ReactPlayer from "react-player";

const App = () => {
  const [url, setUrl] = useState("");
  const [subtitles, setSubtitles] = useState([]);
  const [audioMap, setAudioMap] = useState({});
  const [loading, setLoading] = useState(false);
  const playerRef = useRef(null);

  const handleLoad = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSubtitles(data);
    } catch (e) {
      alert("Error: " + e.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!subtitles.length) return;
    const generate = async () => {
      const map = {};
      for (let sub of subtitles.slice(0, 5)) { // Limit to 5 for testing
        const res = await fetch("http://localhost:5000/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: sub.text, lang: "en" }),
        });
        const data = await res.json();
        if (data.audio) map[sub.text] = data.audio;
      }
      setAudioMap(map);
    };
    generate();
  }, [subtitles]);

  return (
    <div style={{ padding: "50px", textAlign: "center" }}>
      <h1>🎙️ AI Video Dubber</h1>
      <input 
        style={{ width: "50%", padding: "10px" }}
        value={url} 
        onChange={(e) => setUrl(e.target.value)} 
        placeholder="Enter YouTube Link" 
      />
      <button onClick={handleLoad} style={{ padding: "10px 20px", marginLeft: "10px" }}>
        {loading ? "Loading..." : "Start Dubbing"}
      </button>

      <div style={{ marginTop: "30px", display: "flex", justifyContent: "center" }}>
        <ReactPlayer 
          ref={playerRef} 
          url={url} 
          controls 
          onProgress={({ playedSeconds }) => {
            const currentSub = subtitles.find(s => Math.abs(s.start - playedSeconds) < 0.3);
            if (currentSub && audioMap[currentSub.text]) {
              const audio = new Audio(audioMap[currentSub.text]);
              audio.play();
            }
          }}
        />
      </div>
    </div>
  );
};

export default App;