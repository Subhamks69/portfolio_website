require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 3000;

let aiClient = null;
if (process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Path to store messages as backup
const messagesFile = path.join(__dirname, 'messages.json');

if (!fs.existsSync(messagesFile)) {
    fs.writeFileSync(messagesFile, JSON.stringify([]));
}

// Configure Nodemailer Transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// API endpoint to handle contact form submissions
app.post('/api/contact', async (req, res) => {
    const { name, email, message } = req.body;
    
    if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const newMessage = {
        id: Date.now(),
        name,
        email,
        message,
        date: new Date().toISOString()
    };

    try {
        // Save to local JSON as backup
        const messages = JSON.parse(fs.readFileSync(messagesFile));
        messages.push(newMessage);
        fs.writeFileSync(messagesFile, JSON.stringify(messages, null, 2));

        // Send Email if environment variables are set
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            const mailOptions = {
                from: `"${name}" <${process.env.EMAIL_USER}>`,
                to: 'ss6622759@gmail.com', // Your receiving email
                replyTo: email,
                subject: `New Portfolio Message from ${name}`,
                text: `You have received a new message from your portfolio website.\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
                html: `
                    <h3>New Message from Portfolio</h3>
                    <p><strong>Name:</strong> ${name}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Message:</strong></p>
                    <p>${message.replace(/\n/g, '<br>')}</p>
                `
            };

            await transporter.sendMail(mailOptions);
            res.json({ success: true, message: 'Message sent successfully to your email!' });
        } else {
            console.warn("EMAIL_USER and EMAIL_PASS not set in .env. Message saved to local JSON only.");
            res.json({ success: true, message: 'Message saved locally (Email not configured).' });
        }
    } catch (error) {
        console.error('Error handling message:', error);
        res.status(500).json({ success: false, message: 'Internal server error while sending email.' });
    }
});

// Enhanced Rule-Based Chatbot API (Now with Gemini AI support)
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    if (!message) {
        return res.status(400).json({ response: "Please say something!" });
    }

    // Try using Gemini AI if configured
    if (aiClient) {
        try {
            const systemPrompt = `You are a helpful, professional, and friendly AI assistant for Subham Kumar Sahu.
Subham's details:
- Career Objective: Aspiring Technical Artist pursuing a B.Tech in AI & ML, blending Video editing, 3D animation, Game develop and interactive UI/UX design.
- Education: B.Tech in AI & ML at NIST University (2024-2028). GVHSS (2022-2024, 68.16%). SSVM (2012-2022, 85.50%).
- Skills: Video & Motion (Premiere Pro, After Effects, Capcut, DaVinci Resolve, VFX/SFX), GAME & 3D Animation (Blender 3D, Unity, VR, AR), Design (Lightroom, Canva, Figma, Adobe XD), Programming (C, C++, JAVA, PYTHON, HTML, DSA).
- Projects & Experience: Freelance Video Editor & 3D Animator (2022-Present) editing 50+ cinematic videos, animating 10+ 3D projects in Blender. Project Lead for Blender 3D & Unity Game Dev Workshop (2026).
- Contact: ss6622759@gmail.com, +91 7873178585, Ganjam, Odisha.
Keep answers concise (1-3 sentences max). Direct the user to the contact form if they want to hire or collaborate. Do not answer questions outside of Subham's professional life.`;

            const completion = await aiClient.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: message,
                config: {
                    systemInstruction: systemPrompt
                }
            });
            return res.json({ response: completion.text });
        } catch (error) {
            console.error("Gemini API Error:", error);
            // Fallthrough to the rule-based backup below if API fails
        }
    }

    // Rule-based fallback
    const lowerMsg = message.toLowerCase();
    let response = "";

    // Greetings
    if (/hello|hi|hey|greetings|morning/.test(lowerMsg)) {
        const greetings = [
            "Hello! I am Subham's AI assistant. How can I help you today?",
            "Hi there! Curious about Subham's work? Just ask!",
            "Hey! Need info on Subham's skills, education, or projects?"
        ];
        response = greetings[Math.floor(Math.random() * greetings.length)];
    } 
    // Education
    else if (/education|college|study|degree|university|b\.tech|school/.test(lowerMsg)) {
        response = "Subham is currently pursuing a B.Tech in AI & Machine Learning at NIST University, Berhampur (2024-2028). He completed his Senior Secondary at GVHSS with 68.16% and Secondary at SSVM with 85.50%.";
    } 
    // Skills
    else if (/skill|tech|know|software|tool|programming|languages/.test(lowerMsg)) {
        response = "Subham is highly skilled in Video Editing (Premiere Pro, After Effects, DaVinci Resolve), 3D Animation & Games (Blender, Unity), Design (Figma, Adobe XD), and Programming (C, C++, Java, Python, DSA).";
    } 
    // Projects/Experience
    else if (/project|work|experience|portfolio|job|intern/.test(lowerMsg)) {
        response = "Since 2022, Subham has worked as a freelance Video Editor & 3D Animator. He's edited 50+ cinematic videos, created 3D character animations, and even led a Blender 3D & Unity Game Development workshop at NIST University.";
    } 
    // Contact
    else if (/contact|email|phone|hire|reach|number/.test(lowerMsg)) {
        response = "You can easily reach Subham via email at ss6622759@gmail.com, or by phone at +91 7873178585. He's currently based in Ganjam, Odisha.";
    } 
    // Objective
    else if (/objective|goal|future|aim|who are you/.test(lowerMsg)) {
        response = "Subham aims to be a Technical Artist, merging AI, Video Editing, 3D environments, and Game Development to build immersive interactive experiences.";
    } 
    // Fallback
    else {
        const fallbacks = [
            "I'm still learning! You can ask me specifically about Subham's **skills**, **projects**, **education**, or **contact details**.",
            "That's an interesting question. I'm programmed to talk about Subham's professional profile. Ask me about his **experience** or **skills**!",
            "I didn't quite catch that. Would you like to know about Subham's **education** or maybe how to **contact** him?"
        ];
        response = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    res.json({ response });
});

// Serve index.html for all other routes
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
