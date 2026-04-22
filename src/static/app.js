document.addEventListener("DOMContentLoaded", () => {
  const clubsList = document.getElementById("clubs-list");
  const clubDetail = document.getElementById("club-detail");
  const clubFilter = document.getElementById("club-filter");
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let clubs = [];

  function updateMessage(content, isSuccess) {
    messageDiv.textContent = content;
    messageDiv.className = isSuccess ? "success" : "error";
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function buildActivitiesUrl(clubId) {
    if (!clubId) {
      return "/activities";
    }

    const query = new URLSearchParams({ club_id: clubId });
    return `/activities?${query.toString()}`;
  }

  // Function to fetch activities from API
  async function fetchActivities(clubId = "") {
    try {
      const response = await fetch(buildActivitiesUrl(clubId));
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = "<option value=\"\">-- Select an activity --</option>";

      if (Object.keys(activities).length === 0) {
        activitiesList.innerHTML = "<p>No activities found for this club.</p>";
        return;
      }

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;

        // Create participants HTML with delete icons instead of bullet points
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p><strong>Club:</strong> ${details.club_name || "Unknown Club"}</p>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      // Add event listeners to delete buttons
      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  async function fetchClubs() {
    try {
      const response = await fetch("/clubs");
      const clubsResponse = await response.json();
      clubs = clubsResponse;

      clubsList.innerHTML = "";
      clubFilter.innerHTML = "<option value=\"\">All clubs</option>";

      clubs.forEach((club) => {
        const card = document.createElement("article");
        card.className = "club-card";
        card.innerHTML = `
          <h4>${club.name}</h4>
          <p>${club.intro}</p>
          <p><strong>Activities:</strong> ${club.activity_count}</p>
          <p><strong>Members:</strong> ${club.member_count}</p>
          <button type="button" class="view-club-btn" data-club-id="${club.id}">View club</button>
        `;
        clubsList.appendChild(card);

        const option = document.createElement("option");
        option.value = club.id;
        option.textContent = club.name;
        clubFilter.appendChild(option);
      });

      document.querySelectorAll(".view-club-btn").forEach((button) => {
        button.addEventListener("click", () => {
          const selectedClubId = button.getAttribute("data-club-id");
          clubFilter.value = selectedClubId;
          showClubDetail(selectedClubId);
          fetchActivities(selectedClubId);
        });
      });
    } catch (error) {
      clubsList.innerHTML = "<p>Failed to load clubs. Please try again later.</p>";
      console.error("Error fetching clubs:", error);
    }
  }

  async function showClubDetail(clubId) {
    if (!clubId) {
      clubDetail.innerHTML = "<p>Select a club to view details and related activities.</p>";
      return;
    }

    try {
      const response = await fetch(`/clubs/${encodeURIComponent(clubId)}`);
      const club = await response.json();

      const activityItems = Object.entries(club.activities)
        .map(
          ([name, details]) => `<li><strong>${name}</strong> - ${details.schedule}</li>`
        )
        .join("");

      clubDetail.innerHTML = `
        <h4>${club.name}</h4>
        <p>${club.intro}</p>
        <p><strong>Leader:</strong> ${club.leader_email}</p>
        <p><strong>Unique members:</strong> ${club.member_count}</p>
        <h5>Related Activities</h5>
        <ul class="club-activity-list">${activityItems || "<li>No activities yet.</li>"}</ul>
      `;
    } catch (error) {
      clubDetail.innerHTML = "<p>Failed to load club details.</p>";
      console.error("Error fetching club detail:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        updateMessage(result.message, true);

        // Refresh activities list to show updated participants
        fetchActivities(clubFilter.value);
        if (clubFilter.value) {
          showClubDetail(clubFilter.value);
        }
      } else {
        updateMessage(result.detail || "An error occurred", false);
      }
    } catch (error) {
      updateMessage("Failed to unregister. Please try again.", false);
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        updateMessage(result.message, true);
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities(clubFilter.value);
        if (clubFilter.value) {
          showClubDetail(clubFilter.value);
        }
      } else {
        updateMessage(result.detail || "An error occurred", false);
      }
    } catch (error) {
      updateMessage("Failed to sign up. Please try again.", false);
      console.error("Error signing up:", error);
    }
  });

  clubFilter.addEventListener("change", async (event) => {
    const selectedClubId = event.target.value;
    await fetchActivities(selectedClubId);
    await showClubDetail(selectedClubId);
  });

  // Initialize app
  fetchClubs();
  fetchActivities();
});
