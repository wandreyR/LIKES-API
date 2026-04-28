import { createApp } from './app';

const PORT = parseInt(process.env.PORT || '3000', 10);

const app = createApp();

app.listen(PORT, () => {
  console.log(`> API rodando em http://localhost:${PORT}`);
  console.log(`> Swagger em      http://localhost:${PORT}/api/docs`);
  console.log(`> Health em       http://localhost:${PORT}/health`);
});
