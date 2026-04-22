"""
High School Management System API

A super simple FastAPI application that allows students to view and sign up
for extracurricular activities at Mergington High School.
"""

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
import os
from pathlib import Path
import json
from typing import Dict, List, Any

app = FastAPI(
    title="Mergington High School API",
    description="API for viewing and signing up for extracurricular activities"
)

# Mount the static files directory
current_dir = Path(__file__).parent
app.mount(
    "/static",
    StaticFiles(directory=os.path.join(Path(__file__).parent, "static")),
    name="static"
)

data_dir = current_dir / "data"


def load_json_file(file_path: Path) -> Any:
    with file_path.open("r", encoding="utf-8") as json_file:
        return json.load(json_file)


def save_json_file(file_path: Path, data: Any) -> None:
    with file_path.open("w", encoding="utf-8") as json_file:
        json.dump(data, json_file, indent=2)


clubs: List[Dict[str, Any]] = load_json_file(data_dir / "clubs.json")
activities: Dict[str, Dict[str, Any]] = load_json_file(data_dir / "activities.json")
club_lookup: Dict[str, Dict[str, Any]] = {club["id"]: club for club in clubs}


def with_club_name(activity_details: Dict[str, Any]) -> Dict[str, Any]:
    club_id = activity_details.get("club_id")
    club = club_lookup.get(club_id)

    enriched = dict(activity_details)
    enriched["club_name"] = club["name"] if club else "Unknown Club"
    return enriched


def get_club_activity_map() -> Dict[str, Dict[str, Dict[str, Any]]]:
    activity_map: Dict[str, Dict[str, Dict[str, Any]]] = {}

    for activity_name, details in activities.items():
        club_id = details.get("club_id")
        if club_id not in activity_map:
            activity_map[club_id] = {}
        activity_map[club_id][activity_name] = with_club_name(details)

    return activity_map


@app.get("/")
def root():
    return RedirectResponse(url="/static/index.html")


@app.get("/activities")
def get_activities(club_id: str | None = None):
    if club_id is None:
        return {
            name: with_club_name(details)
            for name, details in activities.items()
        }

    if club_id not in club_lookup:
        raise HTTPException(status_code=404, detail="Club not found")

    return {
        name: with_club_name(details)
        for name, details in activities.items()
        if details.get("club_id") == club_id
    }


@app.get("/clubs")
def get_clubs():
    club_activities = get_club_activity_map()
    response = []

    for club in clubs:
        related_activities = club_activities.get(club["id"], {})
        participant_emails = set()

        for details in related_activities.values():
            participant_emails.update(details.get("participants", []))

        response.append(
            {
                "id": club["id"],
                "name": club["name"],
                "intro": club["intro"],
                "leader_email": club["leader_email"],
                "activity_count": len(related_activities),
                "member_count": len(participant_emails)
            }
        )

    return response


@app.get("/clubs/{club_id}")
def get_club_detail(club_id: str):
    club = club_lookup.get(club_id)
    if club is None:
        raise HTTPException(status_code=404, detail="Club not found")

    related_activities = {
        name: with_club_name(details)
        for name, details in activities.items()
        if details.get("club_id") == club_id
    }

    participant_emails = set()
    for details in related_activities.values():
        participant_emails.update(details.get("participants", []))

    return {
        "id": club["id"],
        "name": club["name"],
        "intro": club["intro"],
        "leader_email": club["leader_email"],
        "member_count": len(participant_emails),
        "activities": related_activities
    }


@app.post("/activities/{activity_name}/signup")
def signup_for_activity(activity_name: str, email: str):
    """Sign up a student for an activity"""
    # Validate activity exists
    if activity_name not in activities:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Get the specific activity
    activity = activities[activity_name]

    # Validate student is not already signed up
    if email in activity["participants"]:
        raise HTTPException(
            status_code=400,
            detail="Student is already signed up"
        )

    # Add student
    activity["participants"].append(email)
    save_json_file(data_dir / "activities.json", activities)
    return {"message": f"Signed up {email} for {activity_name}"}


@app.delete("/activities/{activity_name}/unregister")
def unregister_from_activity(activity_name: str, email: str):
    """Unregister a student from an activity"""
    # Validate activity exists
    if activity_name not in activities:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Get the specific activity
    activity = activities[activity_name]

    # Validate student is signed up
    if email not in activity["participants"]:
        raise HTTPException(
            status_code=400,
            detail="Student is not signed up for this activity"
        )

    # Remove student
    activity["participants"].remove(email)
    save_json_file(data_dir / "activities.json", activities)
    return {"message": f"Unregistered {email} from {activity_name}"}
