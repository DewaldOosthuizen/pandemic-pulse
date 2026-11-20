import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://www.google-analytics.com"],
      connectSrc: ["'self'", "https://disease.sh"],
      imgSrc: ["'self'", "data:", "https:"],
      styleSrc: ["'self'", "'unsafe-inline'"], // 'unsafe-inline' required by Ionic/Angular ViewEncapsulation; replace with hashes/nonces in a future hardening pass
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true }
}));

// Serve only the static files from the dist directory
app.use(express.static(path.join(__dirname, 'dist/browser')));

app.get('/*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist/browser', 'index.html'));
});

// Start the app by listening on the default port
app.listen(process.env.APPSETTING_PORT || 3000);
