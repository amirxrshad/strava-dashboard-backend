const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const clientId = process.env.STRAVA_CLIENT_ID;
const clientSecret = process.env.STRAVA_CLIENT_SECRET;
const redirectUri = process.env.STRAVA_REDIRECT_URI;

let refreshToken = null;
let accessToken = null;

app.get('/auth/strava/url', (req, res) => {
  const url = `https://www.strava.com/oauth/authorize?client_id=${clientId}&response_type=code&redirect_uri=${redirectUri}&scope=activity:read_all,profile:read_all`;
  res.json({ url });
});

app.get('/auth/strava/callback', async (req, res) => {
  const code = req.query.code;
  const tokenResponse = await fetch(`https://www.strava.com/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
      grant_type: 'authorization_code'
    })
  });
  const data = await tokenResponse.json();
  refreshToken = data.refresh_token;
  accessToken = data.access_token;
  res.send('Strava connected! You can close this tab and open your app.');
});

app.get('/api/activities', async (req, res) => {
  if (!accessToken) return res.status(401).json({ error: 'Not connected to Strava' });

  const actResponse = await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=10`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const activities = await actResponse.json();
  res.json(activities.map(a => ({
    id: a.id,
    name: a.name,
    distance_m: a.distance,
    moving_time_s: a.moving_time,
    start_date_local: a.start_date_local,
    polyline: a.map.summary_polyline
  })));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
