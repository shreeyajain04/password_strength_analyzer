# PassLens — Password Strength Analyzer

A private, browser-based password strength analyzer built with Spring Boot and vanilla JavaScript. It evaluates password length, complexity, uniqueness, and predictability in real time, then suggests stronger alternatives.

Passwords are analyzed entirely in the browser. Nothing is transmitted to the server.

![PassLens preview](docs/passlens-preview.png)

## Features

- **Live strength score** from 0–100 with five verdict levels: Critical, Weak, Fair, Strong, and Elite.
- **Length, complexity, and uniqueness checks** including uppercase/lowercase mix, numbers, symbols, character variety, sequences, keyboard runs, repeats, dates, and a common-password blocklist.
- **Entropy estimate and crack-time estimate** based on an offline attack at 10 billion guesses per second.
- **Context-aware recommendations** that prioritize the changes with the biggest impact.
- **Strong password generator** producing three cryptographically random alternatives: balanced, fortress, and a memorable passphrase.
- **Reuse guard** that stores only salted SHA-256 fingerprints in `localStorage` and flags a password that has been marked as previously used.
- **Show/hide and copy controls**, sample passwords, keyboard-accessible controls, and a responsive mobile layout.
- **No external dependencies, fonts, trackers, or network requests** at runtime.

## Run locally

Requirements: Java 17+ and Maven (the included Maven wrapper works).

```bash
# Windows
.\mvnw.cmd spring-boot:run

# macOS / Linux
./mvnw spring-boot:run
```

Open <http://localhost:8080>.

If port 8080 is already in use:

```bash
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=8081"
```

Then open <http://localhost:8081>.

## How the score works

The analyzer combines several signals rather than counting character types alone:

1. **Entropy** — `length × log2(character pool)`, where the pool is based on the character types present.
2. **Pattern penalties** — common passwords, sequences (`abc`, `123`), keyboard runs (`qwerty`), repeated characters/blocks, and years.
3. **Practical bonuses** — 12+ and 16+ character thresholds, mixed case, digits, symbols, and varied characters.
4. **Safety caps** — very short passwords and obvious common passwords cannot reach a high score.

Crack-time estimates are illustrative, not guarantees. Real-world cracking speed depends on the hashing algorithm, hardware, and attack strategy.

## Reuse guard

The optional reuse guard lives entirely on the device:

- Click **Save as used** to store a fingerprint of the current password.
- On later checks, PassLens hashes the input with each saved salt and compares the results.
- Only salts, SHA-256 hashes, and timestamps are stored — never plaintext passwords.
- The history is capped at 20 fingerprints and can be cleared at any time.

Because this is a client-side demo, `localStorage` is not a secure password vault. For production, compare against a properly protected server-side password history using a slow password hash such as Argon2id or bcrypt.

## Project structure

```
src/main/resources/static/
├── index.html      # Layout and content
├── styles.css      # Responsive visual system
└── app.js          # Analysis, generator, and reuse-guard logic
```

## Tech stack

- Java 17 / Spring Boot 4
- HTML5, CSS3, and vanilla ES2022 JavaScript
- Web Crypto API (`crypto.subtle` + `crypto.getRandomValues`)
- Browser `localStorage` for the optional reuse history
