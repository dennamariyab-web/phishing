# PhishGuard

A beginner-friendly **cybersecurity phishing awareness simulator** built with HTML, CSS, JavaScript, Flask, and SQLite.

> **Training Simulation Warning:** *Campus Portal* is a fictional organization created strictly for educational awareness. Never enter real emails or passwords.

## Features

- Fictional **Campus Portal** login page with a modern dark-blue cybersecurity theme and responsive white login card.
- Simulated browser address bar (`campus-portal-verify.example/login`) with an interactive **Hint?** toggle explaining look-alike domains and HTTPS padlock misconceptions.
- Educational feedback panel explaining how phishing pages trick users, paired with an interactive red-flag checklist.
- **Simulation Results** page (`/results`) backed by Flask + SQLite showing:
  - Generated Participant ID (`PG-XXXXXX`)
  - Dummy email entered
  - Date and time of submission
  - Whether the demo login form was submitted (`Yes` / `No`)
  - Password status (`Not captured`)

## Privacy & Security Design

- **Passwords are never sent, saved, logged, or displayed.**
- The password field is cleared immediately on submit in the browser before the API call runs.
- The SQLite schema has **no password column**; any unexpected `password` key sent to `/api/submissions` is ignored.
- All SQL queries use parameterized placeholders (`?`) and Jinja2 auto-escaping is enabled on `/results`.
- No external websites, CDNs, or email sending are used.

## Project Structure

```text
phishguard/
├── app.py                  # Local Flask backend & SQLite setup
├── index.html              # Campus Portal simulation & educational panel
├── style.css               # Responsive cybersecurity theme styles
├── script.js               # Client-side validation & safe submission logic
├── requirements.txt        # Python dependency (Flask)
└── templates/
    └── results.html        # Simulation Results table view
```

## How to Run Locally

```bash
pip install -r requirements.txt
python app.py
```

Then open:

- Simulation: `http://127.0.0.1:8080`
- Simulation Results: `http://127.0.0.1:8080/results`
