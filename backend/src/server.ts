import express from 'express';
import cors from 'cors';
import taskRoutes from './modules/task/routes';
import dispatchRoutes from './modules/dispatch/routes';
import checkinRoutes from './modules/checkin/routes';
import durationRoutes from './modules/duration/routes';
import incentiveRoutes from './modules/incentive/routes';
import profileRoutes from './modules/profile/routes';
import statsRoutes from './modules/stats/routes';
import { initMockData } from './mockData';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: 'ok', data: { status: 'running', timestamp: new Date().toISOString() } });
});

app.use('/api/tasks', taskRoutes);
app.use('/api/applications', dispatchRoutes);
app.use('/api/checkin', checkinRoutes);
app.use('/api/duration', durationRoutes);
app.use('/api/incentive', incentiveRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/stats', statsRoutes);

app.use((req, res) => {
  res.status(404).json({ code: 404, message: 'Not Found' });
});

initMockData().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 志愿服务平台后端服务已启动`);
    console.log(`📡 服务地址: http://localhost:${PORT}`);
    console.log(`🏥 健康检查: http://localhost:${PORT}/api/health`);
  });
});

export default app;
