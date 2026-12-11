import env from './src/config/env.js';
import app from './src/app.js';

app.listen(env.port, (err) => {
  if (err) throw err;
  console.log(`Kubico API listening on port ${env.port}`);
});
