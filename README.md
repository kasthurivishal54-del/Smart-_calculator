# Smart Calculator

A responsive browser-based calculator built with **HTML, CSS and JavaScript**.

## Features
- Addition, subtraction, multiplication and division
- Percentage and decimal calculations
- Calculation history (saved in browser `localStorage`)
- Clickable history items to reuse previous results
- Keyboard support: digits, `+ - * / %`, Enter, Backspace and Escape
- Dark and light themes
- Responsive layout for desktop and mobile

## Run locally
1. Download or clone this repository.
2. Open `index.html` in any modern browser.

No installation, build tools or backend are required.

## Publish with GitHub
1. Sign in to [GitHub](https://github.com/).
2. Select **New repository** and name it `smart-calculator`.
3. Choose Public or Private, then create the repository.
4. Extract this project ZIP.
5. Upload the files and folders (`index.html`, `style.css`, `script.js`, `README.md`) to the repository, or use Git:

```bash
git init
git add .
git commit -m "Initial Smart Calculator project"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/smart-calculator.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

## GitHub Pages (optional)
In the repository, open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save. GitHub will provide a public website link after deployment.

## Note about percentage
A standalone percentage is treated as a fraction of 100 (for example, `25%` equals `0.25`).
