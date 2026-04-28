import { createDocSpaceServer } from './app.js';
const port = Number(process.env.PORT || 3000);
createDocSpaceServer().listen(port, '0.0.0.0', () => {
  console.log(`DocSpace running at http://localhost:${port}`);
});
