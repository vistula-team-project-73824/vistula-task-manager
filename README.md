# vistula-task-manager

Task Manager web app – **Practical Assignment 1**, Team Project (IT), Vistula University.

**Author (student ID):** 73824
**GitHub:** vistula-team-project-73824

## Live links

| What | URL |
|------|-----|
| App | https://vistula-team-project-73824.github.io/vistula-task-manager/ |
| Contribution page | https://vistula-team-project-73824.github.io/vistula-task-manager/contribution.html |
| Contribution JSON | https://vistula-team-project-73824.github.io/vistula-task-manager/contribution.json |
| Source code | https://github.com/vistula-team-project-73824/vistula-task-manager |

## About the app

The app lets you create, view, edit, complete/reopen and delete tasks. Tasks are kept in a Supabase PostgreSQL table, so they stay after a page reload. There is also a simple filter (All / Open / Done).

Built with:
- plain HTML + CSS + JavaScript (no frameworks)
- Supabase REST API (`fetch()` calls)
- GitHub Pages for hosting

### Database table `tasks`

- `id` – bigint, primary key (auto)
- `title` – text, not null
- `description` – text
- `completed` – boolean, default `false`

### API calls

- `GET /rest/v1/tasks?select=*` – list tasks
- `GET /rest/v1/tasks?id=eq.{id}&select=*` – one task
- `POST /rest/v1/tasks` – add task
- `PATCH /rest/v1/tasks?id=eq.{id}` – update task
- `DELETE /rest/v1/tasks?id=eq.{id}` – delete task

Only the public (publishable) Supabase key is stored in `config.json`. The database contains test data only.
