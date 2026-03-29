const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Reminder = require('./models/Reminder');

dotenv.config();

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log(err));

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

app.get('/', (req, res) => {
  res.send('DoDaily Backend Running');
});

app.post('/api/reminders', async (req, res) => {
  try {
    const { title, email, reminderTime } = req.body;

    const reminder = new Reminder({
      title,
      email,
      reminderTime
    });

    await reminder.save();

    res.status(201).json({
      message: 'Reminder saved successfully'
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
});

cron.schedule('* * * * *', async () => {
  console.log('Checking reminders...');

  const now = new Date();

  const reminders = await Reminder.find({
    sent: false,
    reminderTime: { $lte: now }
  });

  for (const reminder of reminders) {
    try {
      reminder.sent = true;
      await reminder.save();

      await transporter.sendMail({
        from: '"DoDaily Reminder" <gaddelikhitasree@gmail.com>',
        to: reminder.email,
        subject: 'Reminder Notification',
        text: `Reminder: ${reminder.title}`
      });

      console.log(`Email sent to ${reminder.email}`);
    } catch (error) {
      console.log(error);
    }
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});