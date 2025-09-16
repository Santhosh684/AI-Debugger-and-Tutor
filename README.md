# AI Debugger and Tutor

## 📌 Overview
The **AI Debugger and Tutor** is a developer-assistant tool that simplifies debugging and accelerates coding workflows.  
It integrates **AI-powered debugging support** with a **VS Code Extension frontend** and a **FastAPI backend**, allowing developers to handle errors, get explanations, and learn concepts directly within their coding environment.

This project is currently in **Day4 development stage** and already includes **core backend–frontend communication**, **manual error logging**, and **AI-assisted tutoring capabilities**.

---

## 🎯 Objectives
- Provide **AI-powered explanations** for errors encountered during coding.
- Maintain **structured session-wise history** of user queries and responses.
- Enable **seamless debugging workflow inside VS Code** without switching tools.
- Act as both a **debugging assistant** and a **tutor** for learning error-related concepts.

---

## 🚀 Features (Day4 Snapshot)

### 🔹 Backend (FastAPI Service Layer)
- **Error Handling API** – accepts user-provided error messages and forwards them for AI-based explanation.  
- **Tutoring API** – explains concepts behind the errors and suggests fixes.  
- **Database Integration** – stores sessions, queries, and AI responses.  

### 🔹 Frontend (VS Code Extension)
- **Custom Sidebar Panel** integrated with backend APIs.  
- **Error Submission UI** for sending errors manually to backend.  
- **Response Display** inside VS Code (solutions, explanations).  
- **Session Support (Basic)** – ongoing debugging history is tracked.  

### 🔹 AI Assistance
- **Error Explanation** – simple, beginner-friendly breakdown of errors.  
- **Solution Guidance** – actionable debugging steps.  
- **Tutoring Mode** – conceptual understanding of why errors occur.  

---

## 🛠️ Planned Features

### Backend Enhancements
- **Improved Session Management** – better history tracking, timestamps, and session switching.  
- **Auto Error Fetching API** – automatically capture terminal errors instead of manual copy-paste.  

### Frontend Enhancements
- **UI/UX Tuning** – improve sidebar design, formatting of responses, and history navigation.  
- **Session Selector** – allow switching between multiple sessions directly inside VS Code.  

### Integration Goals
- Create a **single-click workflow**:  
  `Error detected → Sent to backend → AI analysis → Solution displayed in VS Code`.  
- Ensure **real-time debugging assistance**.  

---

## 📅 Out-of-Scope (Future Sprints)
- **Auto Error Fetching from Terminal** – ❗ High-priority feature planned for **next sprint**.  
- **Extended AI Modes** – code optimization, performance hints (future roadmap).  

---

## ⚡ Commands to Run the Project

### Step 1: Install dependencies
```bash
# Install Python packages
pip install -r requirements.txt
# Install NPM packages
npm install
```

### Step 2: Run the Backend

Open VS Code with the backend as root directory and run:
```bash
uvicorn main:app --reload
```
### Step 3: Run the Extension
Open another VS Code with the extensions folder as root directory and run:
```bash
npm run compile
```

### Step 4: Launch Extension

Inside the extensions VS Code window, press F5.

A new VS Code window will pop up.

On the left sidebar, scroll to the bottom and find AI Debugger and Tutor.


