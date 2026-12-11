
import { app } from './app';

const PORT = Number(process.env.PORT || 8000);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rudi Tour Guide API running on port ${PORT}`);
});

server.on('error', (error) => {
  console.error('Server startup error:', error);
  process.exit(1);
});
