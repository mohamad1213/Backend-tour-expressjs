import { app } from './app';

const PORT = Number(process.env.PORT || 8000);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rudi Tour Guide API running on port ${PORT}`);
});