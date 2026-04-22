# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- View all clubs with summaries and member counts
- View per-club details and related activities
- Filter activities by club
- Sign up for activities

## Getting Started

1. Install the dependencies:

   ```
   pip install fastapi uvicorn
   ```

2. Run the application:

   ```
   python app.py
   ```

3. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                          | Description                                                         |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| GET    | `/clubs`                                                          | Get all clubs with metadata and activity/member summary             |
| GET    | `/clubs/{club_id}`                                                | Get details for a single club and all related activities            |
| GET    | `/activities`                                                     | Get all activities with their details and current participant count |
| GET    | `/activities?club_id={club_id}`                                  | Get only activities associated with a specific club                 |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu` | Sign up for an activity                                             |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | Remove a student from an activity                                   |

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Clubs** - Stored in `data/clubs.json`:

   - Club identifier (`id`)
   - Display name
   - Intro/summary
   - Club leader email

2. **Activities** - Stored in `data/activities.json` and uses activity name as identifier:

   - Associated club (`club_id`)
   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

3. **Students** - Uses email as identifier:
   - Name
   - Grade level

Activity and club definitions are editable via JSON files instead of hard-coded Python dictionaries.
Participant changes are persisted back to `data/activities.json`.
