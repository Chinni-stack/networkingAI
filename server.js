const express = require('express'), path = require('path');
require('./db'); // loads .env, so this must stay above routes/auth
const app = express();

// Phone OTP login. Must come before every other route and the static files.
app.set('trust proxy', 1); // Render runs behind a proxy
app.use(require('./routes/auth'));

app.use(express.json({ limit: '300mb' }));
app.use('/api', require('./routes/api'));
app.use('/api/messages', require('./routes/messages'));
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running on port ${port}`));