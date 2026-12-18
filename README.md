To make your synced GitHub repository a live public web app that any staff member or supervisor can open and use for $0 (no billing or credit card required), follow these 3 steps:


Step 1: Publish the App to a Free Public URL


Sign in with GitHub on Cloudflare Pages (dash.cloudflare.com), Netlify (app.netlify.com), or Vercel (vercel.com).

Choose Import from Git / GitHub and select your synced repository.

Set the build options:

Build command: npm run build

Output directory: dist

Click Deploy. After ~1 minute, you will get a live https://... URL that updates automatically whenever you push changes to GitHub.
(If you deploy using GitHub Pages under username.github.io/repo-name, use npx vite build --base=/repo-name/ in your GitHub Actions workflow so assets load under the repository subpath.)

Step 2: Connect a Free Shared Google Sheet (So All Users Share Data)


By default, browser storage is saved per device. To let all users share classrooms, video approvals, and 160-hour logs across devices for free:

Open your live VIDEOTRACK URL and sign in as Supervisor.

Go to Classrooms → Get Free Code.gs and click Copy Code.gs.

Create a blank Google Sheet in Google Drive, open Extensions → Apps Script, paste the code into Code.gs, and save.

Click Deploy → New deployment → Select type: Web app:

Execute as: Me

Who has access: Anyone

Copy the generated Web App URL (https://script.google.com/macros/s/.../exec), paste it into VIDEOTRACK → Classrooms → Connect Free Sheet URL, and click Connect.

Step 3: Onboard Your Team


In Classrooms, create a Classroom (e.g., CLS-2026-8492) and register each staff member's Name and Email.

Click Copy Invite Link (this link automatically attaches your free Google Sheet bridge) and share it with your staff along with their Classroom ID.

Staff open the link, enter their name, email, and assigned Classroom ID, and start watching approved videos toward their 160-hour KPI.
