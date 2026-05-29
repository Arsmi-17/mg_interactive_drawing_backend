# WebGL Email Backend

Unity WebGL builds cannot send email through SMTP directly because browsers do not allow raw SMTP socket connections. Windows/editor builds can use `SmtpEmailSender` directly, but WebGL must call an HTTPS backend endpoint.

This folder contains an example Node/Express endpoint:

`send-drawing-email-node.js`

## Install

```bash
npm install express nodemailer cors
```

Or from this folder:

```bash
npm install
npm start
```

The backend reads the project root `.env` automatically.

## Environment

Use the root `.env.example` as the safe reference file. Your local `.env` can contain the real values, but it is ignored by git.

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=admin.arsmi@gmail.com
SMTP_PASS=your-gmail-app-password
SMTP_FROM=admin.arsmi@gmail.com
SMTP_SENDER_NAME=ArsmiGames
EMAIL_ENDPOINT_TOKEN=optional-shared-secret
PORT=3000
```

Use a Gmail app password for `SMTP_PASS`. Do not put the app password in Unity for WebGL builds.

Unity WebGL does not read `.env` automatically. The `.env` values are a reference for the Inspector and for the backend process. For a WebGL build, `Http Email Endpoint Url` must be assigned in `SmtpEmailSender` before building, or loaded by a runtime config script.

Use different ports locally:

- WebGL static build: `python -m http.server 8001`
- Email backend: `npm start` from `Backend`, with `PORT=5999`

Do not run the Python static server on `5999`, because Unity sends `POST /send-drawing-email` to that port and Python's static server does not support POST.

Free hosting providers such as Render can sleep when inactive. The Unity client handles that by closing the email popup immediately after a valid send click, queueing the request in memory, and retrying the HTTP email endpoint while the backend wakes up.

## Unity Setup

In `SmtpEmailSender`:

- `Delivery Mode`: `Auto`
- `Local Http Email Endpoint Url`: `http://localhost:5999/send-drawing-email`
- `Hosted Https Email Endpoint Url`: `https://your-server.com/send-drawing-email`
- `Http Email Endpoint Token`: same value as `EMAIL_ENDPOINT_TOKEN`, if you use one

With `Auto`:

- Windows/editor uses direct SMTP.
- WebGL uses the HTTP endpoint.

Supabase image upload and database logging already use `UnityWebRequest`, so they work on Windows and WebGL as long as CORS/policies allow the request.

## Supabase Storage Policies

For WebGL, Unity must use the public `anon` key, not the service-role key. If storage RLS is enabled, uploads will fail until the bucket has policies for the paths the client writes.

Run the SQL in:

`Supabase/storage-policies.sql`

That policy allows:

- public read from `interactive_drawings`
- anon uploads only to `downloads/`
- anon updates only to `downloads/`, needed because the Unity upload request uses `x-upsert=true`

It intentionally does not allow anon writes to `defaults/`. Seed/default drawings should be uploaded once from a trusted place, such as the Supabase dashboard, an editor/admin build, or a backend using the service-role key.
