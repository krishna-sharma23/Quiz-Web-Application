# 🧠 Quiz Web Application

A Django and MySQL quiz web application where users can create quizzes, take timed attempts, view scores, and use AI to help generate questions.

## 📖 Overview

Quiz Web Application is a student project built with Python, Django, MySQL, HTML, CSS, and JavaScript. Registered users can create quizzes containing multiple-choice and descriptive questions. Quiz attempts are timed, answers are evaluated automatically, and scores are stored and shown on a leaderboard.

The project also uses the OpenRouter AI API for AI-assisted quiz generation.

## 🚀 Features

- 👤 User registration and login
- 🔐 Secure password hashing using Django's password hashers
- 🔑 Django sessions for logged-in users
- 📝 Quiz creation with title, topic, duration, and questions
- ✅ Multiple-choice and descriptive-answer questions
- ⏱️ Timed quiz attempts
- ⚡ Automatic answer evaluation and score calculation
- 📊 Quiz results page
- 💾 Score storage
- 🏆 Leaderboard
- 🤖 AI-assisted quiz and question generation

## 🌟 Benefits

- **Saves time:** AI assistance helps with writing quiz questions.
- **Quick feedback:** Scores are calculated automatically.
- **Flexible quizzes:** Supports both multiple-choice and descriptive questions.
- **Timed practice:** Users can practise answering within a set duration.
- **Encourages improvement:** The leaderboard lets users compare scores.
- **Good for learning:** Shows how a Django app works with a database, a frontend, and an external API.

## 🛠️ Technology Stack

| Area | Technology |
|------|------------|
| Language | Python |
| Backend | Django |
| Database | MySQL |
| Frontend | HTML, CSS, JavaScript |
| AI | OpenRouter AI API |

## ⚙️ Installation and Setup

### Prerequisites

- Python 3
- MySQL Server
- Git
- An [OpenRouter](https://openrouter.ai/) API key

### 1. Clone the repository

```bash
git clone https://github.com/krishna-sharma23/Quiz-Web-Application.git
cd Quiz-Web-Application
```

### 2. Create and activate a virtual environment

```bash
python -m venv venv
```

Windows (Command Prompt):

```bash
venv\Scripts\activate
```

macOS / Linux:

```bash
source venv/bin/activate
```

### 3. Install dependencies

If the repository includes a `requirements.txt` file:

```bash
pip install -r requirements.txt
```

Otherwise, install the common packages and any others imported by the project:

```bash
pip install django mysqlclient python-dotenv requests
```

### 4. Create the MySQL database

```sql
CREATE DATABASE quiz_db CHARACTER SET utf8mb4;
```

## 🔒 Environment Variables

Create a `.env.example` file with placeholder values:

```env
SECRET_KEY=your_django_secret_key
DEBUG=True

DB_NAME=quiz_db
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_PORT=3306

OPENROUTER_API_KEY=your_openrouter_api_key
```

Copy it to a new file named `.env` in the location where `settings.py` loads it, then add your own values.

Windows (Command Prompt):

```bash
copy .env.example .env
```

macOS / Linux:

```bash
cp .env.example .env
```

> ⚠️ Never commit your `.env` file. Add it to `.gitignore`. The variable names above must match those used in the project's code.

## 🗄️ Database Migrations

Go to the folder containing `manage.py`:

```bash
cd myproject
```

Apply the migrations:

```bash
python manage.py migrate
```

If you change any models, create new migrations first:

```bash
python manage.py makemigrations
python manage.py migrate
```

## ▶️ Run the Development Server

```bash
python manage.py runserver
```

Open this address in your browser:

```text
http://127.0.0.1:8000/
```

## 🎯 Basic Usage

1. Register a new account.
2. Log in with your account.
3. Create a quiz by adding a title, topic, and duration.
4. Add multiple-choice or descriptive questions, or use AI assistance to generate them.
5. Start a quiz and answer the questions before time runs out.
6. Submit your answers and view your score on the results page.
7. Check the leaderboard.

> 💡 Review AI-generated questions and answers, as they may contain mistakes.

## 🔮 Future Improvements

- Quiz editing and deletion controls
- Question categories and difficulty levels
- Search and filters for quizzes
- Personal dashboard with attempt history
- Improved mobile-friendly design
- Automated tests
- Deployment to a live server

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a new branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes:
   ```bash
   git commit -m "Add your feature"
   ```
4. Push the branch:
   ```bash
   git push origin feature/your-feature-name
   ```
5. Open a pull request.

## 📄 License

License information will be added here.
