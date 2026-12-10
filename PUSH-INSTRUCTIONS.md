# Push this project to your own GitHub

This folder is the complete PassLens project, ready to push. No `.git` history included — you start fresh with your own account.

## 1. Create an empty repo on GitHub

Go to https://github.com/new

- **Repository name:** `password-strength-analyzer`
- **Visibility:** Public (or Private, your choice)
- **Do NOT** check "Add a README", ".gitignore" or "license" — the project already has them.

Click **Create repository**.

## 2. Push the code

Open a terminal (PowerShell, Git Bash, or the terminal in VS Code) inside this folder and run:

```bash
git init -b main
git add .
git commit -m "Build PassLens password strength analyzer"
git remote add origin https://github.com/YOUR-USERNAME/password-strength-analyzer.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username. When prompted, sign in to your GitHub account.

## 3. Run it locally (optional)

Requires **Java 17+**.

```bash
# Windows
.\mvnw.cmd spring-boot:run

# macOS / Linux
./mvnw spring-boot:run
```

Then open http://localhost:8080 in your browser.

## What's inside

- `src/main/resources/static/` — the whole app (HTML, CSS, JS); all password analysis runs in the browser
- `src/test/java/` — Spring Boot tests
- `docs/passlens-preview.png` — screenshot used in the README
- `README.md` — full feature list and how it works
