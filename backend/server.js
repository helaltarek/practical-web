const express = require('express');
const fs = require('fs');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

const DATA_FILE = './data.json';

function readData() {
  const data = fs.readFileSync(DATA_FILE);
  return JSON.parse(data);
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.post('/login', (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username required' });

  let data = readData();
  let user = data.users.find(u => u.username === username);
  if (!user) {
    const newId = data.users.length ? Math.max(...data.users.map(u => u.id)) + 1 : 1;
    user = { id: newId, username };
    data.users.push(user);
    writeData(data);
  }
  res.json({ id: user.id });
});

app.get('/tasks', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'User ID required' });

  const data = readData();
  const tasks = data.tasks.filter(t => t.userId == userId);
  res.json(tasks);
});

app.post('/tasks', (req, res) => {
  const { userId, text, status } = req.body;
  if (!userId || !text) return res.status(400).json({ error: 'User ID and text required' });

  let data = readData();
  const newId = data.tasks.length ? Math.max(...data.tasks.map(t => t.id)) + 1 : 1;
  const task = { id: newId, userId: parseInt(userId), text, status: status || 'New' };
  data.tasks.push(task);
  writeData(data);
  res.json(task);
});
app.put('/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status required' });

  let data = readData();
  const task = data.tasks.find(t => t.id == id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  task.status = status;
  writeData(data);
  res.json(task);
});

app.delete('/tasks/:id', (req, res) => {
  const { id } = req.params;
  let data = readData();
  const index = data.tasks.findIndex(t => t.id == id);
  if (index === -1) return res.status(404).json({ error: 'Task not found' });

  data.tasks.splice(index, 1);
  writeData(data);
  res.json({ message: 'Task deleted' });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
