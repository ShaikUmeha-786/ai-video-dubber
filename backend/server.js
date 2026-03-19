import express from 'express';
import axios from 'axios';
import cors from 'cors';
import { XMLParser } from 'fast-xml-parser';

const app = express();
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "" });

app.use(cors());
app.use(express.json());

// --- CONFIGURATION ---
const MURF_API_KEY = "ap2_bf84c267-be38-4912-83b1-3e9577448f0c";
const PORT = 5000;

// --- TRANSCRIPT ENGINE ---
async function getTranscript(videoUrl) {
    const videoIdMatch = videoUrl.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
    if (!videoIdMatch) throw new Error("Invalid YouTube URL");
    const videoId = videoIdMatch[1];

    console.log(`🔍 Processing Video: ${videoId}`);

    // Mimic a mobile device to bypass desktop security checks
    const { data: html } = await axios.get(`https://www.youtube.com/watch?v=${videoId}`, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
            'Accept-Language': 'en-US,en;q=0.9'
        }
    });

    // Extract the caption URL string directly from the HTML source
    const marker = '"baseUrl":"';
    const index = html.indexOf(marker);
    
    if (index === -1) {
        throw new Error("YouTube blocked this IP or Captions are disabled. ACTION: Switch to Mobile Hotspot and try again!");
    }

    const start = index + marker.length;
    const end = html.indexOf('"', start);
    let captionUrl = html.substring(start, end).replace(/\\u0026/g, '&');

    // Fetch and Parse the XML
    const { data: xmlText } = await axios.get(captionUrl);
    const jsonObj = parser.parse(xmlText);
    const textElements = jsonObj.transcript?.text;

    if (!textElements) throw new Error("Transcript data is empty for this video.");

    // Standardize format for Frontend
    const transcriptArray = Array.isArray(textElements) ? textElements : [textElements];

    return transcriptArray.map(item => ({
        start: parseFloat(item.start || 0),
        text: String(item['#text'] || item.text || item['_'] || "")
            .replace(/&amp;/g, '&')
            .replace(/&#39;/g, "'")
            .replace(/<[^>]*>/g, '') 
            .trim()
    })).filter(line => line.text.length > 0);
}

// --- API ENDPOINTS ---