const express = require('express');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

const app = express();
const port = 3000;
const DATA_FILE = 'tasks.json';

// Настройка хранения файлов
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Подключаем EJS
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));
app.use(bodyParser.urlencoded({ extended: true }));

// Загрузка задач из файла
let tasks = [];
if (fs.existsSync(DATA_FILE)) {
  tasks = fs.readJsonSync(DATA_FILE);
}

// Сохраняем задачи в файл
function saveTasks() {
  fs.writeJsonSync(DATA_FILE, tasks, { spaces: 2 });
}

// Главная страница
app.get('/', (req, res) => {
  const filter = req.query.filter || 'all';
  const sort = req.query.sort || 'default'; // 'default' или 'deadline'

  let filteredTasks = tasks;

  // Фильтр по статусу
  if (filter !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.status === filter);
  }

  // Сортировка по дедлайну
  if (sort === 'deadline') {
    filteredTasks = filteredTasks.slice().sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  res.render('index', { tasks: filteredTasks, filter, sort });
});

// Добавление новой задачи
app.post('/add', upload.single('file'), (req, res) => {
  const { title, status, dueDate } = req.body;
  // const file = req.file ? req.file.filename : null;
  const file = req.file ? {
  savedName: req.file.filename,  // имя файла на сервере
  originalName: req.file.originalname // оригинальное имя файла
  } : null;


  tasks.push({
    id: Date.now(),
    title,
    status,
    dueDate,
    file
  });

  saveTasks();
  res.redirect('/');
});

// Изменение статуса задачи
app.post('/update/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  tasks = tasks.map(task => task.id == id ? { ...task, status } : task);
  saveTasks();
  res.redirect('/');
});

// Удаление задачи
app.post('/delete/:id', (req, res) => {
  const { id } = req.params;
  tasks = tasks.filter(task => task.id != id);
  saveTasks();
  res.redirect('/');
});

// Запуск сервера
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
