const app = require('./index');

const PORT = process.env.PORT || 5000;

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`MeterMind PK API listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
