# Business Scout

Business Scout is a Manifest V3 Chrome extension that turns the active browser tab into a quick business intelligence snapshot. It runs fully on the client side, opens in Chrome's side panel, and extracts brand signals such as business name, description, logo, and public social profile links without sending page data to an external server.

## Highlights

- Manifest V3 side panel extension built with vanilla JavaScript.
- Live updates when the active tab changes or a page reloads.
- Business data extraction from page metadata, headings, favicon and logo hints, and outbound social links.
- Cyber-style dark UI with glassmorphism, glowing accents, staged entrance motion, and a typewriter-style scout brief.
- One-click copy action for pasting the business profile into outreach notes, CRMs, or research documents.

## What It Extracts

Business Scout attempts to collect the following data from the currently active website:

- Business name
- Business description from Open Graph, meta description, Twitter metadata, or visible page copy
- Business logo from inline logo candidates, Open Graph image, Twitter image, or site icons
- Social links for Facebook, X, LinkedIn, and Instagram

## How It Works

The extension uses three main pieces:

1. `content.js`
   Scans the current page and extracts the available business signals directly from the DOM.

2. `background.js`
   Tracks active-tab changes and page reloads, updates side panel availability per tab, and forwards extracted data to the side panel.

3. `sidepanel.html`, `sidepanel.css`, and `sidepanel.js`
   Render the business snapshot in a polished UI and animate the generated scout brief.

## Project Structure

```text
.
|-- background.js
|-- content.js
|-- icons/
|   |-- icon-16.png
|   |-- icon-32.png
|   |-- icon-48.png
|   `-- icon-128.png
|-- manifest.json
|-- README.md
|-- sidepanel.css
|-- sidepanel.html
`-- sidepanel.js
```

## Installation

### Load Unpacked In Chrome

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click `Load unpacked`.
4. Select this project folder.
5. Open any business website.
6. Open the Business Scout side panel.

### Reload After Changes

1. Go back to `chrome://extensions`.
2. Click the reload icon on Business Scout.
3. Refresh the website tab you are testing.

## GitHub Setup

### Initialize Git Locally

```powershell
git init
git add .
git commit -m "Initial commit: Business Scout Chrome extension"
```

### Connect To GitHub Remote

Replace `YOUR_USERNAME` with your GitHub username.

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/business-scout.git
git push -u origin main
```

If you use GitHub CLI and are already authenticated, you can create the remote repository from the terminal:

```powershell
gh repo create business-scout --public --source . --remote origin --push
```

## Chrome Web Store Packaging

To create a zip package for store upload:

```powershell
Compress-Archive -Path .\* -DestinationPath .\Business-Scout.zip -Force
```

## Privacy Notes

Business Scout is designed to run fully on the client side.

- It reads the content of the currently active tab.
- It does not require a backend server.
- It does not need external APIs to produce the current business snapshot.

If you later add analytics, cloud sync, or remote AI summarization, update the privacy description before publishing.

## Suggested GitHub Description

`Cyber-styled Chrome side panel extension that extracts business identity, brand assets, and social links from the active website in real time.`

## Suggested GitHub Topics

`chrome-extension`, `manifest-v3`, `side-panel`, `web-scraping`, `vanilla-javascript`, `business-intelligence`, `ui-design`

## Future Improvements

- Add more robust logo detection for complex brand systems.
- Expand social detection to YouTube, TikTok, and GitHub.
- Add export formats such as JSON or CSV.
- Add heuristics for better business-name cleanup on agencies and SaaS landing pages.
- Add screenshots and a polished promo banner for the Chrome Web Store listing.

## License

No license file is included yet. Add a license before publishing publicly if you want to define reuse permissions.