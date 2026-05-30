// Super Admin Panel SPA Routing Controller

let currentAdminView = "";

let adminView = (url, initFunc, params) => {
    // Check administrative authorization
    let adminUser = localStorage.getItem("admin_user");
    if (!adminUser) {
        window.location.href = "admin-login.html";
        return;
    }

    // Update active state in sidebar
    updateAdminSidebarActive(url);

    // Fetch view template
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.send();
    xhr.addEventListener("readystatechange", () => {
        if (xhr.readyState == 4) {
            if (xhr.status == 200) {
                document.querySelector("#admin-viewport").innerHTML = xhr.responseText;
                if (initFunc) initFunc(params);
            } else {
                document.querySelector("#admin-viewport").innerHTML = `
                    <div class="alert alert-danger m-4">
                        <h4><i class="fas fa-exclamation-circle"></i> View Load Error</h4>
                        <p class="mb-0">Failed to load administrative module template: ${url}</p>
                    </div>`;
            }
        }
    });
};

let updateAdminSidebarActive = (url) => {
    document.querySelectorAll(".admin-menu-item").forEach(item => item.classList.remove("active"));
    
    let map = {
        "admin_dashboard.html": "#menu-dashboard",
        "admin_users.html": "#menu-users",
        "admin_teams.html": "#menu-teams",
        "admin_matches.html": "#menu-matches",
        "admin_tournaments.html": "#menu-tournaments",
        "admin_venues.html": "#menu-venues",
        "admin_announcements.html": "#menu-announcements",
        "admin_banners.html": "#menu-banners",
        "admin_reports.html": "#menu-reports",
        "admin_roles.html": "#menu-roles",
        "admin_settings.html": "#menu-settings",
        "admin_broadcast.html": "#menu-broadcast",
        "admin_logs.html": "#menu-logs",
        "admin_approvals.html": "#menu-approvals",
        "admin_errors.html": "#menu-errors"
    };

    let selector = map[url];
    if (selector) {
        let el = document.querySelector(selector);
        if (el) el.classList.add("active");
    }
};

let checkAdminSession = () => {
    let adminUserStr = localStorage.getItem("admin_user");
    if (!adminUserStr) {
        window.location.href = "admin-login.html";
        return false;
    }
    
    let user = JSON.parse(adminUserStr);
    
    // Set admin name/details in header
    let nameEl = document.querySelector("#admin-profile-name");
    if (nameEl) nameEl.innerText = user.name;
    
    let roleEl = document.querySelector("#admin-role-breadcrumbs");
    if (roleEl) {
        roleEl.innerText = user.role === "super_admin" ? "Super Admin" : "Administrator";
    }

    let avatarEl = document.querySelector("#admin-header-avatar");
    if (avatarEl && user.profile_image) {
        avatarEl.src = user.profile_image;
    }
    
    // Hide super admin exclusive sidebar elements if standard admin
    if (user.role !== "super_admin") {
        let excl = ["#menu-roles", "#menu-logs", "#menu-settings"];
        excl.forEach(id => {
            let el = document.querySelector(id);
            if (el) el.classList.add("d-none");
        });
    }
    
    return true;
};

// Initial View Loaders

let loadAdminDashboard = () => {
    adminView("admin_dashboard.html", initAdminDashboard);
};

let loadAdminUsers = () => {
    adminView("admin_users.html", initAdminUsers);
};

let loadAdminTeams = () => {
    adminView("admin_teams.html", initAdminTeams);
};

let loadAdminMatches = () => {
    adminView("admin_matches.html", initAdminMatches);
};

let loadAdminTournaments = () => {
    adminView("admin_tournaments.html", initAdminTournaments);
};

let loadAdminVenues = () => {
    adminView("admin_venues.html", initAdminVenues);
};

let loadAdminAnnouncements = () => {
    adminView("admin_announcements.html", initAdminAnnouncements);
};

let loadAdminBanners = () => {
    adminView("admin_banners.html", initAdminBanners);
};

let loadAdminReports = () => {
    adminView("admin_reports.html", initAdminReports);
};

let loadAdminRoles = () => {
    adminView("admin_roles.html", initAdminRoles);
};

let loadAdminSettings = () => {
    adminView("admin_settings.html", initAdminSettings);
};

let loadAdminBroadcast = () => {
    adminView("admin_broadcast.html", initAdminBroadcast);
};

let loadAdminLogs = () => {
    adminView("admin_logs.html", initAdminLogs);
};

let loadAdminApprovals = () => {
    adminView("admin_approvals.html", initAdminApprovals);
};

let loadAdminErrors = () => {
    adminView("admin_errors.html", initAdminErrors);
};

let logoutAdmin = () => {
    localStorage.removeItem("admin_user");
    window.location.href = "admin-login.html";
};

// Module Visual Initialization Logic

function initAdminDashboard() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=dashboard_stats", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                // Populate TOP CARDS
                document.querySelector("#val-total-users").innerText = res.stats.total_users;
                document.querySelector("#val-total-teams").innerText = res.stats.total_teams;
                document.querySelector("#val-live-matches").innerText = res.stats.live_matches;
                document.querySelector("#val-tournaments").innerText = res.stats.tournaments;
                document.querySelector("#val-total-matches").innerText = res.stats.total_matches;
                document.querySelector("#val-reports").innerText = res.stats.reports;

                // Render Live Matches
                let liveList = document.querySelector("#live-matches-ticker");
                if (liveList) {
                    liveList.innerHTML = "";
                    if (res.live_matches.length === 0) {
                        liveList.innerHTML = `<p class="text-muted small text-center p-3">No active live matches</p>`;
                    } else {
                        res.live_matches.forEach(m => {
                            let matchData = JSON.parse(m.match_data);
                            let score1 = matchData.teamScoreboard ? matchData.teamScoreboard[0].totalRunScored + '/' + matchData.teamScoreboard[0].wicketFall : '0/0';
                            let score2 = matchData.teamScoreboard ? matchData.teamScoreboard[1].totalRunScored + '/' + matchData.teamScoreboard[1].wicketFall : '0/0';
                            let currentOvers = matchData.teamScoreboard ? (matchData.teamScoreboard[matchData.runningInnings].ballsPlayed / 6).toFixed(1) : '0.0';
                            
                            let card = `
                                <div class="live-match-ticker-card">
                                    <div class="live-ticker-teams">
                                        <div class="live-ticker-team-row">
                                            <span class="live-ticker-team-name">
                                                <img src="https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=30&h=30&q=80" alt="team">
                                                ${m.team1}
                                            </span>
                                            <span class="live-ticker-score">${score1}</span>
                                        </div>
                                        <div class="live-ticker-team-row">
                                            <span class="live-ticker-team-name">
                                                <img src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=30&h=30&q=80" alt="team">
                                                ${m.team2}
                                            </span>
                                            <span class="live-ticker-score">${score2}</span>
                                        </div>
                                    </div>
                                    <div class="live-ticker-info">
                                        <span class="live-ticker-type">Overs: ${currentOvers}</span>
                                        <span class="badge-live-pulse">LIVE</span>
                                    </div>
                                </div>`;
                            liveList.innerHTML += card;
                        });
                    }
                }

                // Render Recent Activities
                let activityList = document.querySelector("#recent-activity-list");
                if (activityList) {
                    activityList.innerHTML = "";
                    res.activities.forEach(act => {
                        let bulletClass = "register";
                        let bulletIcon = "fa-user-plus";
                        if (act.action.includes("team")) { bulletClass = "team"; bulletIcon = "fa-users"; }
                        else if (act.action.includes("match")) { bulletClass = "match"; bulletIcon = "fa-cricket-bat-ball"; }
                        else if (act.action.includes("tournament")) { bulletClass = "tournament"; bulletIcon = "fa-trophy"; }
                        else if (act.action.includes("Settings") || act.action.includes("permissions")) { bulletClass = "report"; bulletIcon = "fa-shield-halved"; }

                        let item = `
                            <div class="activity-feed-item">
                                <div class="activity-icon-bullet ${bulletClass}">
                                    <i class="fas ${bulletIcon}"></i>
                                </div>
                                <div class="activity-feed-details">
                                    <p class="activity-feed-text">${act.action}</p>
                                    <p class="activity-feed-time">${act.created_at}</p>
                                </div>
                            </div>`;
                        activityList.innerHTML += item;
                    });
                }

                // Render Top Tournaments
                let tournamentList = document.querySelector("#tournaments-table-tbody");
                if (tournamentList) {
                    tournamentList.innerHTML = "";
                    res.tournaments_list.forEach((t, index) => {
                        let row = `
                            <tr>
                                <td>${index + 1}</td>
                                <td class="fw-bold">${t.name}</td>
                                <td>${t.teams_count}</td>
                                <td>${t.matches_count}</td>
                                <td><span class="admin-badge ${t.status}">${t.status}</span></td>
                            </tr>`;
                        tournamentList.innerHTML += row;
                    });
                }

                // Render Top Teams
                let teamsList = document.querySelector("#teams-table-tbody");
                if (teamsList) {
                    teamsList.innerHTML = "";
                    res.teams_list.forEach((team, index) => {
                        let row = `
                            <tr>
                                <td>${index + 1}</td>
                                <td class="fw-bold">${team.name}</td>
                                <td>${team.matches_played}</td>
                                <td>${team.win_percentage}%</td>
                            </tr>`;
                        teamsList.innerHTML += row;
                    });
                }
            }
        }
    };
}

function initAdminUsers() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_users", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#users-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(user => {
                    let avatar = user.profile_image ? user.profile_image : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
                    let row = `
                        <tr>
                            <td>
                                <div class="admin-table-avatar-info">
                                    <img src="${avatar}" alt="user">
                                    <div>
                                        <div class="fw-bold">${user.name}</div>
                                        <div class="text-muted small" style="font-size: 11px;">ID: #${user.id}</div>
                                    </div>
                                </div>
                            </td>
                            <td>${user.mobile}</td>
                            <td><span class="admin-badge ${user.role === 'super_admin'?'banned':(user.role==='admin'?'upcoming':'active')}" style="font-weight:700;">${user.role}</span></td>
                            <td><span class="admin-badge ${user.status === 'banned' ? 'banned' : 'active'}">${user.status}</span></td>
                            <td>
                                <button class="btn-admin-action me-2" onclick="editUserModalOpen(${user.id}, '${user.name.replace(/'/g, "\\'")}', '${user.mobile}', '${user.email ? user.email.replace(/'/g, "\\'") : ''}', '${user.role}', '${user.status}')">Edit</button>
                                <button class="btn-admin-action ban" onclick="deleteUser(${user.id})" ${user.role === 'super_admin' ? 'disabled' : ''}>Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function changeUserRole(userId, role) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_user", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: userId, role: role }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminUsers();
        }
    };
}

function toggleUserBan(userId, currentStatus) {
    let newStatus = currentStatus === 'banned' ? 'active' : 'banned';
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_user", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: userId, status: newStatus }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminUsers();
        }
    };
}

function initAdminTeams() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_teams", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#teams-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(team => {
                    let logo = team.logo ? team.logo : 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=50&h=50&q=80';
                    let verifiedBadge = team.is_verified == 1 ? '<i class="fas fa-circle-check text-primary ms-1"></i>' : '';
                    let verifyBtnText = team.is_verified == 1 ? 'Unverify' : 'Verify';
                    
                    let row = `
                        <tr>
                            <td>
                                <div class="admin-table-avatar-info">
                                    <img src="${logo}" alt="logo">
                                    <div class="fw-bold">${team.name} ${verifiedBadge}</div>
                                </div>
                            </td>
                            <td>${team.captain}</td>
                            <td>${team.matches_played}</td>
                            <td>${team.wins}</td>
                            <td>${team.win_percentage}%</td>
                            <td>
                                <button class="btn-admin-action verify me-2" onclick="toggleTeamVerify(${team.id}, ${team.is_verified})">${verifyBtnText}</button>
                                <button class="btn-admin-action me-2" onclick="editTeamModalOpen(${team.id}, '${team.name.replace(/'/g, "\\'")}', '${team.captain.replace(/'/g, "\\'")}', '${team.logo ? team.logo.replace(/'/g, "\\'") : ''}', ${team.matches_played}, ${team.wins}, ${team.win_percentage})">Edit</button>
                                <button class="btn-admin-action ban" onclick="deleteTeam(${team.id})">Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function toggleTeamVerify(teamId, currentVal) {
    let newVal = currentVal == 1 ? 0 : 1;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_team", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: teamId, is_verified: newVal }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminTeams();
        }
    };
}

function deleteTeam(teamId) {
    if (!confirm("Are you sure you want to delete this team?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_team", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: teamId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminTeams();
        }
    };
}

function initAdminMatches() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_matches", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#matches-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(m => {
                    let badgeClass = m.status === 'completed' ? 'active' : (m.status === 'running' ? 'upcoming' : 'banned');
                    let row = `
                        <tr>
                            <td>#${m.id}</td>
                            <td class="fw-bold">${m.title}</td>
                            <td>${m.team1} vs ${m.team2}</td>
                            <td>${m.venue}</td>
                            <td><span class="admin-badge ${badgeClass}">${m.status}</span></td>
                            <td>${m.winner ? m.winner : '-'}</td>
                            <td>
                                <button class="btn-admin-action me-2" onclick="editMatchModalOpen(${m.id}, '${m.title.replace(/'/g, "\\'")}', '${m.team1.replace(/'/g, "\\'")}', '${m.team2.replace(/'/g, "\\'")}', '${m.venue.replace(/'/g, "\\'")}', '${m.status}', '${m.winner ? m.winner.replace(/'/g, "\\'") : ''}', '${m.start_time}')">Edit</button>
                                <button class="btn-admin-action me-2" onclick="editMatchScoreModal(${m.id})">Score</button>
                                <button class="btn-admin-action ban me-2" onclick="forceStopMatch(${m.id})">Cancel</button>
                                <button class="btn-admin-action ban" onclick="deleteMatch(${m.id})">Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function forceStopMatch(matchId) {
    if (!confirm("Are you sure you want to force cancel this match?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_match", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: matchId, status: 'cancelled' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminMatches();
        }
    };
}

function editMatchScoreModal(matchId) {
    // Open dynamic editor overlay or alert for scorer
    alert("Score Correction Panel: Selected Match #" + matchId + ". Fetching ball-by-ball inputs for correction.");
}

function initAdminTournaments() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_tournaments", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#tournaments-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(t => {
                    let row = `
                        <tr>
                            <td>#${t.id}</td>
                            <td class="fw-bold">${t.name}</td>
                            <td>${t.teams_count}</td>
                            <td>${t.matches_count}</td>
                            <td><span class="admin-badge ${t.status}">${t.status}</span></td>
                            <td>
                                <button class="btn-admin-action me-2" onclick="editTournamentModalOpen(${t.id}, '${t.name.replace(/'/g, "\\'")}', ${t.teams_count}, ${t.matches_count}, '${t.status}')">Edit</button>
                                <button class="btn-admin-action me-2" onclick="changeTournamentStatus(${t.id}, 'live')">Start</button>
                                <button class="btn-admin-action me-2" onclick="changeTournamentStatus(${t.id}, 'completed')">Close</button>
                                <button class="btn-admin-action ban" onclick="deleteTournament(${t.id})">Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function changeTournamentStatus(tournamentId, status) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_tournament", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: tournamentId, status: status }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminTournaments();
        }
    };
}

function createTournamentSubmit() {
    let name = document.querySelector("#new-tourn-name").value.trim();
    let teams = document.querySelector("#new-tourn-teams").value.trim();
    if (!name) return alert("Tournament name required");
    
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=create_tournament", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ name: name, teams_count: teams }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                document.querySelector("#new-tourn-name").value = "";
                initAdminTournaments();
            }
        }
    };
}

function initAdminVenues() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_venues", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#venues-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(v => {
                    let row = `
                        <tr>
                            <td>#${v.id}</td>
                            <td class="fw-bold">${v.name}</td>
                            <td>${v.location}</td>
                            <td><span class="admin-badge ${v.status === 'active' ? 'active':'banned'}">${v.status}</span></td>
                            <td>
                                <button class="btn-admin-action me-2" onclick="editVenueModalOpen(${v.id}, '${v.name.replace(/'/g, "\\'")}', '${v.location.replace(/'/g, "\\'")}', '${v.status}')">Edit</button>
                                <button class="btn-admin-action ban" onclick="deleteVenue(${v.id})">Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function deleteVenue(venueId) {
    if (!confirm("Delete this venue?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_venue", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: venueId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminVenues();
        }
    };
}

function createVenueSubmit() {
    let name = document.querySelector("#new-venue-name").value.trim();
    let location = document.querySelector("#new-venue-loc").value.trim();
    if (!name) return alert("Venue name required");
    
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=create_venue", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ name: name, location: location }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            document.querySelector("#new-venue-name").value = "";
            document.querySelector("#new-venue-loc").value = "";
            initAdminVenues();
        }
    };
}

function initAdminAnnouncements() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_announcements", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#ann-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(a => {
                    let row = `
                        <tr>
                            <td class="fw-bold">${a.title}</td>
                            <td>${a.content}</td>
                            <td>${a.target_role}</td>
                            <td><span class="admin-badge active">${a.status}</span></td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function createAnnSubmit() {
    let title = document.querySelector("#new-ann-title").value.trim();
    let content = document.querySelector("#new-ann-content").value.trim();
    let role = document.querySelector("#new-ann-role").value;
    if (!title || !content) return alert("Title and content are required");
    
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=create_announcement", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ title: title, content: content, target_role: role }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            document.querySelector("#new-ann-title").value = "";
            document.querySelector("#new-ann-content").value = "";
            initAdminAnnouncements();
        }
    };
}

function initAdminBanners() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_banners", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#banners-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(b => {
                    let row = `
                        <tr>
                            <td>#${b.id}</td>
                            <td><img src="${b.image_url}" alt="banner" style="height: 40px; border-radius: 8px;"></td>
                            <td>${b.link ? b.link : '-'}</td>
                            <td><span class="admin-badge active">${b.status}</span></td>
                            <td>
                                <button class="btn-admin-action ban" onclick="deleteBanner(${b.id})">Delete</button>
                            </td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function createBannerSubmit() {
    let url = document.querySelector("#new-banner-url").value.trim();
    let link = document.querySelector("#new-banner-link").value.trim();
    if (!url) return alert("Banner Image URL is required");

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=create_banner", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ image_url: url, link: link }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                document.querySelector("#new-banner-url").value = "";
                document.querySelector("#new-banner-link").value = "";
                initAdminBanners();
            }
        }
    };
}

function deleteBanner(bannerId) {
    if (!confirm("Are you sure you want to delete this banner?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_banner", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: bannerId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminBanners();
        }
    };
}

let reportsCache = [];
let reportsActiveTab = 'all';

function initAdminReports() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_reports", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                reportsCache = res.data || [];
                
                // Update KPI Cards
                let total = reportsCache.length;
                let pending = reportsCache.filter(r => r.status === 'pending').length;
                let resolved = reportsCache.filter(r => r.status === 'resolved').length;
                let abuse = reportsCache.filter(r => r.type === 'abuse').length;
                let fake = reportsCache.filter(r => r.type === 'fake').length;
                let score = reportsCache.filter(r => r.type === 'score_error').length;
                
                let elTotal = document.getElementById("reports-kpi-total");
                let elPending = document.getElementById("reports-kpi-pending");
                let elResolved = document.getElementById("reports-kpi-resolved");
                let elAbuse = document.getElementById("reports-kpi-abuse");
                let elFake = document.getElementById("reports-kpi-fake");
                let elScore = document.getElementById("reports-kpi-score");
                
                if (elTotal) elTotal.innerText = total;
                if (elPending) elPending.innerText = pending;
                if (elResolved) elResolved.innerText = resolved;
                if (elAbuse) elAbuse.innerText = abuse;
                if (elFake) elFake.innerText = fake;
                if (elScore) elScore.innerText = score;
                
                // Render table
                filterReportsData();
            }
        }
    };
}

function filterReportsTab(tab, btn) {
    reportsActiveTab = tab;
    // Remove active class from all tab buttons
    document.querySelectorAll("#reports-tabs .nav-link").forEach(el => el.classList.remove("active"));
    // Add active class to clicked button
    if (btn) btn.classList.add("active");
    filterReportsData();
}

function filterReportsData() {
    let typeFilterEl = document.getElementById("reports-type-filter");
    let searchInputEl = document.getElementById("reports-search-input");
    let tbody = document.querySelector("#reports-table-tbody");
    
    if (!tbody) return;
    
    let typeFilter = typeFilterEl ? typeFilterEl.value : 'all';
    let searchQuery = searchInputEl ? searchInputEl.value.toLowerCase().trim() : '';
    
    tbody.innerHTML = "";
    
    let filtered = reportsCache.filter(r => {
        // Filter by tab status
        if (reportsActiveTab !== 'all' && r.status !== reportsActiveTab) return false;
        
        // Filter by type
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        
        // Filter by search query
        if (searchQuery !== '') {
            let matchesId = r.id.toString().includes(searchQuery);
            let matchesDesc = r.description.toLowerCase().includes(searchQuery);
            let matchesReporter = r.reported_by.toLowerCase().includes(searchQuery);
            let matchesTarget = r.target_name && r.target_name.toLowerCase().includes(searchQuery);
            return matchesId || matchesDesc || matchesReporter || matchesTarget;
        }
        
        return true;
    });
    
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4"><i class="fas fa-circle-info me-2"></i>No matching complaints found</td></tr>`;
        return;
    }
    
    filtered.forEach(r => {
        let typeText = "Unknown";
        let typeIcon = "fa-question-circle";
        let typeColor = "var(--admin-text-muted)";
        
        if (r.type === 'abuse') {
            typeText = "Abuse (Team)";
            typeIcon = "fa-users-rectangle";
            typeColor = "var(--admin-primary)";
        } else if (r.type === 'fake') {
            typeText = "Fake Stats (User)";
            typeIcon = "fa-users-gear";
            typeColor = "var(--admin-purple)";
        } else if (r.type === 'score_error') {
            typeText = "Score Error (Match)";
            typeIcon = "fa-cricket-bat-ball";
            typeColor = "var(--admin-blue)";
        }
        
        let targetHtml = `<span class="text-muted small">None (ID #${r.item_id})</span>`;
        if (r.target_details) {
            let details = r.target_details;
            if (r.type === 'abuse') {
                let logo = details.logo ? details.logo : 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=50&h=50&q=80';
                targetHtml = `
                    <div class="admin-table-avatar-info">
                        <img src="${logo}" alt="team" style="border-radius: 4px; border: 1px solid var(--admin-border);">
                        <div>
                            <div class="fw-bold text-dark">${details.name}</div>
                            <div class="text-muted small" style="font-size: 10px;">Captain: ${details.captain}</div>
                        </div>
                    </div>`;
            } else if (r.type === 'fake') {
                let avatar = details.profile_image ? details.profile_image : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
                targetHtml = `
                    <div class="admin-table-avatar-info">
                        <img src="${avatar}" alt="user" style="border-radius: 50%;">
                        <div>
                            <div class="fw-bold text-dark">${details.name}</div>
                            <div class="text-muted small" style="font-size: 10px;">Role: ${details.role} | ${details.status}</div>
                        </div>
                    </div>`;
            } else if (r.type === 'score_error') {
                targetHtml = `
                    <div class="admin-table-avatar-info">
                        <div class="d-flex align-items-center justify-content-center bg-light border text-primary rounded-circle" style="width: 32px; height: 32px;">
                            <i class="fas fa-cricket-bat-ball"></i>
                        </div>
                        <div>
                            <div class="fw-bold text-dark">${details.title}</div>
                            <div class="text-muted small" style="font-size: 10px;">${details.team1} vs ${details.team2}</div>
                        </div>
                    </div>`;
            }
        }
        
        let dateStr = r.created_at ? r.created_at : '-';
        let actionButtons = "";
        
        if (r.status === 'pending') {
            actionButtons = `
                <button class="btn-admin-action me-1" onclick="moderateEntityOpen(${r.id})" title="Moderate Entity"><i class="fas fa-screwdriver-wrench me-1"></i>Moderate</button>
                <button class="btn-admin-action verify" onclick="resolveReport(${r.id})" title="Resolve/Dismiss Complaint"><i class="fas fa-check me-1"></i>Dismiss</button>
            `;
        } else {
            actionButtons = `
                <button class="btn-admin-action me-1" onclick="moderateEntityOpen(${r.id})" title="View Entity"><i class="fas fa-eye me-1"></i>View Target</button>
                <span class="text-success small fw-bold ms-2"><i class="fas fa-circle-check"></i> Resolved</span>
            `;
        }
        
        let row = `
            <tr>
                <td>#${r.id}</td>
                <td>${targetHtml}</td>
                <td>
                    <span class="fw-bold small d-flex align-items-center gap-1" style="color: ${typeColor};">
                        <i class="fas ${typeIcon}" style="width: 14px;"></i> ${typeText}
                    </span>
                </td>
                <td style="max-width: 320px; white-space: normal; word-wrap: break-word;" class="small">${r.description}</td>
                <td>${r.reported_by}</td>
                <td class="text-muted small">${dateStr}</td>
                <td><span class="admin-badge ${r.status}">${r.status}</span></td>
                <td style="text-align: right;">
                    <div class="d-flex justify-content-end gap-1">
                        ${actionButtons}
                    </div>
                </td>
            </tr>`;
        tbody.innerHTML += row;
    });
}

function resolveReport(reportId) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_report", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: reportId, status: 'resolved' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            initAdminReports();
        }
    };
}

function moderateEntityOpen(reportId) {
    let report = reportsCache.find(r => r.id === reportId);
    if (!report) return;
    
    document.getElementById("mod-report-id").value = report.id;
    document.getElementById("mod-target-id").value = report.item_id;
    document.getElementById("mod-target-type").value = report.type;
    
    // Quick resolve button state
    let qrBtn = document.getElementById("btn-mod-quick-resolve");
    if (qrBtn) {
        if (report.status === 'resolved') {
            qrBtn.style.display = 'none';
        } else {
            qrBtn.style.display = 'block';
        }
    }
    
    let previewEl = document.getElementById("mod-target-preview");
    let fieldsEl = document.getElementById("moderation-form-fields");
    
    if (!previewEl || !fieldsEl) return;
    
    previewEl.innerHTML = "";
    fieldsEl.innerHTML = "";
    
    if (!report.target_details) {
        previewEl.innerHTML = `
            <div class="text-danger fw-bold w-100 text-center py-2">
                <i class="fas fa-exclamation-triangle me-2"></i>Target entity (ID #${report.item_id}) could not be retrieved. It may have been deleted.
            </div>`;
        fieldsEl.innerHTML = `<p class="text-muted text-center py-3">No moderation updates available for deleted entities.</p>`;
        
        let modal = new bootstrap.Modal(document.getElementById('moderateReportModal'));
        modal.show();
        return;
    }
    
    let target = report.target_details;
    
    if (report.type === 'abuse') {
        // Team Moderation
        let logo = target.logo ? target.logo : 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
        previewEl.innerHTML = `
            <img src="${logo}" alt="Team Logo" class="rounded border" style="width: 60px; height: 60px; object-fit: cover; flex-shrink: 0;">
            <div>
                <h6 class="fw-bold mb-1 text-dark">${target.name}</h6>
                <p class="mb-0 text-muted small">Captain: ${target.captain} | Verified: ${target.is_verified == 1 ? 'Yes' : 'No'}</p>
                <p class="mb-0 text-muted small">Matches: ${target.matches_played} | Wins: ${target.wins}</p>
            </div>`;
            
        fieldsEl.innerHTML = `
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Team Name</label>
                <input type="text" id="mod-team-name" class="form-control rounded-3" style="font-size: 14px;" value="${target.name.replace(/"/g, '&quot;')}" required>
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Captain Name</label>
                <input type="text" id="mod-team-captain" class="form-control rounded-3" style="font-size: 14px;" value="${target.captain.replace(/"/g, '&quot;')}" required>
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Logo Image URL</label>
                <input type="url" id="mod-team-logo" class="form-control rounded-3" style="font-size: 14px;" value="${target.logo ? target.logo.replace(/"/g, '&quot;') : ''}">
            </div>
            <div class="row">
                <div class="col-4 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Played</label>
                    <input type="number" id="mod-team-played" class="form-control rounded-3" style="font-size: 14px;" value="${target.matches_played}" required min="0">
                </div>
                <div class="col-4 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Wins</label>
                    <input type="number" id="mod-team-wins" class="form-control rounded-3" style="font-size: 14px;" value="${target.wins}" required min="0">
                </div>
                <div class="col-4 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Win Ratio %</label>
                    <input type="number" id="mod-team-percentage" class="form-control rounded-3" style="font-size: 14px;" value="${target.win_percentage}" required min="0" max="100" step="0.01">
                </div>
            </div>`;
            
    } else if (report.type === 'fake') {
        // User Moderation
        let avatar = target.profile_image ? target.profile_image : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
        previewEl.innerHTML = `
            <img src="${avatar}" alt="User Avatar" class="rounded-circle" style="width: 60px; height: 60px; object-fit: cover; flex-shrink: 0;">
            <div>
                <h6 class="fw-bold mb-1 text-dark">${target.name}</h6>
                <p class="mb-0 text-muted small">Mobile: ${target.mobile} | Role: ${target.role}</p>
                <p class="mb-0 text-muted small">Status: <span class="badge ${target.status === 'banned' ? 'bg-danger':'bg-success'}">${target.status}</span></p>
            </div>`;
            
        fieldsEl.innerHTML = `
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Full Name</label>
                <input type="text" id="mod-user-name" class="form-control rounded-3" style="font-size: 14px;" value="${target.name.replace(/"/g, '&quot;')}" required>
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Mobile Number</label>
                <input type="tel" id="mod-user-mobile" class="form-control rounded-3" style="font-size: 14px;" value="${target.mobile}" required maxlength="10">
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Email Address</label>
                <input type="email" id="mod-user-email" class="form-control rounded-3" style="font-size: 14px;" value="${target.email ? target.email.replace(/"/g, '&quot;') : ''}">
            </div>
            <div class="row">
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">System Role</label>
                    <select id="mod-user-role" class="form-select rounded-3" style="font-size: 14px;">
                        <option value="player" ${target.role === 'player'?'selected':''}>Player</option>
                        <option value="scorer" ${target.role === 'scorer'?'selected':''}>Scorer</option>
                        <option value="organizer" ${target.role === 'organizer'?'selected':''}>Organizer</option>
                        <option value="admin" ${target.role === 'admin'?'selected':''}>Admin</option>
                        <option value="super_admin" ${target.role === 'super_admin'?'selected':''} ${target.role !== 'super_admin' ? 'disabled' : ''}>Super Admin</option>
                    </select>
                </div>
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Status</label>
                    <select id="mod-user-status" class="form-select rounded-3" style="font-size: 14px;">
                        <option value="active" ${target.status === 'active'?'selected':''}>Active</option>
                        <option value="banned" ${target.status === 'banned'?'selected':''}>Banned</option>
                    </select>
                </div>
            </div>`;
            
    } else if (report.type === 'score_error') {
        // Match Moderation
        previewEl.innerHTML = `
            <div class="d-flex align-items-center justify-content-center bg-light border text-primary rounded-circle shadow-sm" style="width: 50px; height: 50px; flex-shrink: 0;">
                <i class="fas fa-cricket-bat-ball fa-lg"></i>
            </div>
            <div>
                <h6 class="fw-bold mb-1 text-dark">${target.title}</h6>
                <p class="mb-0 text-muted small">${target.team1} vs ${target.team2}</p>
                <p class="mb-0 text-muted small">Venue: ${target.venue} | Winner: ${target.winner ? target.winner : '-'}</p>
            </div>`;
            
        fieldsEl.innerHTML = `
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Match Title</label>
                <input type="text" id="mod-match-title" class="form-control rounded-3" style="font-size: 14px;" value="${target.title.replace(/"/g, '&quot;')}" required>
            </div>
            <div class="row">
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Team 1</label>
                    <input type="text" id="mod-match-team1" class="form-control rounded-3" style="font-size: 14px;" value="${target.team1.replace(/"/g, '&quot;')}" required>
                </div>
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Team 2</label>
                    <input type="text" id="mod-match-team2" class="form-control rounded-3" style="font-size: 14px;" value="${target.team2.replace(/"/g, '&quot;')}" required>
                </div>
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Venue</label>
                <input type="text" id="mod-match-venue" class="form-control rounded-3" style="font-size: 14px;" value="${target.venue.replace(/"/g, '&quot;')}" required>
            </div>
            <div class="row">
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Winner</label>
                    <input type="text" id="mod-match-winner" class="form-control rounded-3" style="font-size: 14px;" value="${target.winner ? target.winner.replace(/"/g, '&quot;') : ''}">
                </div>
                <div class="col-6 mb-3 text-start">
                    <label class="form-label text-muted small fw-bold mb-1">Status</label>
                    <select id="mod-match-status" class="form-select rounded-3" style="font-size: 14px;">
                        <option value="running" ${target.status === 'running'?'selected':''}>Running</option>
                        <option value="completed" ${target.status === 'completed'?'selected':''}>Completed</option>
                        <option value="cancelled" ${target.status === 'cancelled'?'selected':''}>Cancelled</option>
                    </select>
                </div>
            </div>
            <div class="mb-3 text-start">
                <label class="form-label text-muted small fw-bold mb-1">Start Time</label>
                <input type="text" id="mod-match-time" class="form-control rounded-3" style="font-size: 14px;" value="${target.start_time.replace(/"/g, '&quot;')}" required>
            </div>`;
    }
    
    let modal = new bootstrap.Modal(document.getElementById('moderateReportModal'));
    modal.show();
}

function submitReportModeration() {
    let reportId = parseInt(document.getElementById("mod-report-id").value);
    let targetId = parseInt(document.getElementById("mod-target-id").value);
    let type = document.getElementById("mod-target-type").value;
    
    let xhr = new XMLHttpRequest();
    let payload = {};
    let url = "";
    
    if (type === 'abuse') {
        url = "app/admin-api.php?action=edit_team";
        payload = {
            id: targetId,
            name: document.getElementById("mod-team-name").value.trim(),
            captain: document.getElementById("mod-team-captain").value.trim(),
            logo: document.getElementById("mod-team-logo").value.trim(),
            matches_played: parseInt(document.getElementById("mod-team-played").value),
            wins: parseInt(document.getElementById("mod-team-wins").value),
            win_percentage: parseFloat(document.getElementById("mod-team-percentage").value)
        };
    } else if (type === 'fake') {
        url = "app/admin-api.php?action=edit_user_full";
        payload = {
            id: targetId,
            name: document.getElementById("mod-user-name").value.trim(),
            mobile: document.getElementById("mod-user-mobile").value.trim(),
            email: document.getElementById("mod-user-email").value.trim(),
            role: document.getElementById("mod-user-role").value,
            status: document.getElementById("mod-user-status").value
        };
    } else if (type === 'score_error') {
        url = "app/admin-api.php?action=edit_match_full";
        payload = {
            id: targetId,
            title: document.getElementById("mod-match-title").value.trim(),
            team1: document.getElementById("mod-match-team1").value.trim(),
            team2: document.getElementById("mod-match-team2").value.trim(),
            venue: document.getElementById("mod-match-venue").value.trim(),
            status: document.getElementById("mod-match-status").value,
            winner: document.getElementById("mod-match-winner").value.trim(),
            start_time: document.getElementById("mod-match-time").value.trim()
        };
    }
    
    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify(payload));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                // Auto resolve/dismiss report if it's currently pending
                let report = reportsCache.find(r => r.id === reportId);
                if (report && report.status === 'pending') {
                    // Let's resolve the complaint as well since we successfully updated it!
                    let resXhr = new XMLHttpRequest();
                    resXhr.open("POST", "app/admin-api.php?action=update_report", true);
                    resXhr.setRequestHeader("Content-Type", "application/json");
                    resXhr.send(JSON.stringify({ id: reportId, status: 'resolved' }));
                    resXhr.onreadystatechange = function() {
                        if (resXhr.readyState == 4) {
                            closeModerationModal();
                            initAdminReports();
                        }
                    };
                } else {
                    closeModerationModal();
                    initAdminReports();
                }
            } else {
                alert("Error updating entity: " + res.message);
            }
        }
    };
}

function quickResolveCurrentReport() {
    let reportId = parseInt(document.getElementById("mod-report-id").value);
    if (!reportId) return;
    
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=update_report", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: reportId, status: 'resolved' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            closeModerationModal();
            initAdminReports();
        }
    };
}

function closeModerationModal() {
    let modalEl = document.getElementById('moderateReportModal');
    if (modalEl) {
        let modal = bootstrap.Modal.getInstance(modalEl);
        if (modal) {
            modal.hide();
        }
    }
}

function initAdminRoles() {
    // Super admin custom role permissions mapping
}

function initAdminSettings() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_settings", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                res.data.forEach(s => {
                    let input = document.querySelector(`#setting-${s.setting_key}`);
                    if (input) {
                        if (input.type === 'checkbox') {
                            input.checked = s.setting_value === 'true';
                        } else {
                            input.value = s.setting_value;
                        }
                    }
                });
            }
        }
    };
}

function saveSettingsSubmit() {
    let settings = [
        { key: 'wide_ball_runs', val: document.querySelector('#setting-wide_ball_runs').value },
        { key: 'no_ball_runs', val: document.querySelector('#setting-no_ball_runs').value },
        { key: 'free_hit_enabled', val: document.querySelector('#setting-free_hit_enabled').checked ? 'true' : 'false' },
        { key: 'powerplay_overs', val: document.querySelector('#setting-powerplay_overs').value },
        { key: 'super_over_enabled', val: document.querySelector('#setting-super_over_enabled').checked ? 'true' : 'false' }
    ];

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=save_settings", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ settings: settings }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            alert("Cricket Operating Rules updated successfully!");
        }
    };
}

function initAdminLogs() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_logs", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#logs-table-tbody");
                tbody.innerHTML = "";
                res.data.forEach(l => {
                    let row = `
                        <tr>
                            <td>#${l.id}</td>
                            <td>${l.created_at}</td>
                            <td class="fw-bold">${l.action}</td>
                            <td><code>${l.ip_address}</code></td>
                        </tr>`;
                    tbody.innerHTML += row;
                });
            }
        }
    };
}

function initAdminBroadcast() {
    // Set up broadcast handlers
}

function sendBroadcastSubmit() {
    let type = document.querySelector("#broadcast-type").value;
    let message = document.querySelector("#broadcast-msg").value.trim();
    if (!message) return alert("Broadcast message cannot be empty");

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=broadcast", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ type: type, message: message }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            alert("Broadcast broadcasted successfully to all platform players via " + type.toUpperCase());
            document.querySelector("#broadcast-msg").value = "";
        }
    };
}

function initAdminApprovals() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_pending_approvals", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                // Render Pending Teams
                let teamsTbody = document.querySelector("#pending-teams-tbody");
                if (teamsTbody) {
                    teamsTbody.innerHTML = "";
                    if (res.teams.length === 0) {
                        teamsTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-3">No pending team approvals</td></tr>`;
                    } else {
                        res.teams.forEach(team => {
                            let logo = team.logo ? team.logo : 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=50&h=50&q=80';
                            let row = `
                                <tr>
                                    <td>
                                        <div class="admin-table-avatar-info">
                                            <img src="${logo}" alt="logo">
                                            <div class="fw-bold">${team.name}</div>
                                        </div>
                                    </td>
                                    <td>${team.captain}</td>
                                    <td><span class="admin-badge pending">${team.status}</span></td>
                                    <td>
                                        <button class="btn-admin-action verify me-2" onclick="approveTeam(${team.id})"><i class="fas fa-check me-1"></i> Approve</button>
                                        <button class="btn-admin-action ban" onclick="rejectTeam(${team.id})"><i class="fas fa-times me-1"></i> Reject</button>
                                    </td>
                                </tr>`;
                            teamsTbody.innerHTML += row;
                        });
                    }
                }

                // Render Pending Tournaments
                let tournTbody = document.querySelector("#pending-tournaments-tbody");
                if (tournTbody) {
                    tournTbody.innerHTML = "";
                    if (res.tournaments.length === 0) {
                        tournTbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-3">No pending tournament approvals</td></tr>`;
                    } else {
                        res.tournaments.forEach(tourn => {
                            let row = `
                                <tr>
                                    <td class="fw-bold">${tourn.name}</td>
                                    <td>${tourn.teams_count} Teams</td>
                                    <td>${tourn.matches_count} Matches</td>
                                    <td><span class="admin-badge pending">${tourn.status}</span></td>
                                    <td>
                                        <button class="btn-admin-action verify me-2" onclick="approveTournament(${tourn.id})"><i class="fas fa-check me-1"></i> Approve</button>
                                        <button class="btn-admin-action ban" onclick="rejectTournament(${tourn.id})"><i class="fas fa-times me-1"></i> Reject</button>
                                    </td>
                                </tr>`;
                            tournTbody.innerHTML += row;
                        });
                    }
                }
            }
        }
    };
}

function approveTeam(id) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=approve_item", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: id, type: 'team' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === 'success') {
                initAdminApprovals();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function rejectTeam(id) {
    if (!confirm("Are you sure you want to reject and delete this team?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=reject_item", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: id, type: 'team' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === 'success') {
                initAdminApprovals();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function approveTournament(id) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=approve_item", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: id, type: 'tournament' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === 'success') {
                initAdminApprovals();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function rejectTournament(id) {
    if (!confirm("Are you sure you want to reject and delete this tournament?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=reject_item", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: id, type: 'tournament' }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === 'success') {
                initAdminApprovals();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function initAdminErrors() {
    let xhr = new XMLHttpRequest();
    xhr.open("GET", "app/admin-api.php?action=list_errors", true);
    xhr.send();
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let tbody = document.querySelector("#errors-table-tbody");
                if (tbody) {
                    tbody.innerHTML = "";
                    if (res.data.length === 0) {
                        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-3">No active system exceptions logged</td></tr>`;
                    } else {
                        res.data.forEach(err => {
                            let userId = err.user_id ? `User #${err.user_id}` : '<span class="text-muted">Anonymous</span>';
                            let stackTraceContent = err.stack_trace ? `
                                <button class="btn btn-sm btn-outline-secondary py-0.5 px-2 font-monospace" style="font-size: 11px;" onclick="toggleStackTraceView(${err.id})">
                                    Show Stack
                                </button>
                                <pre id="stack-${err.id}" class="d-none bg-dark text-white p-2 rounded-2 mt-2 text-start font-monospace small" style="max-height: 150px; overflow: auto; white-space: pre-wrap; font-size: 10px;">${err.stack_trace}</pre>
                            ` : '<span class="text-muted small">No Trace</span>';
                            
                            let row = `
                                <tr>
                                    <td><strong>#${err.id}</strong></td>
                                    <td class="text-danger small fw-bold" style="max-width: 250px; word-wrap: break-word; white-space: normal;">${err.message}</td>
                                    <td class="small text-muted font-monospace" style="max-width: 200px; word-wrap: break-word; white-space: normal;">
                                        ${err.source}<br>
                                        <span class="badge bg-light text-dark font-monospace border">Line ${err.lineno}:${err.colno}</span>
                                    </td>
                                    <td>${userId}</td>
                                    <td class="small text-muted">${err.created_at}</td>
                                    <td>
                                        <div class="d-flex align-items-center gap-2">
                                            ${stackTraceContent}
                                            <button class="btn-admin-action verify" onclick="resolveSystemError(${err.id})"><i class="fas fa-check-double me-1"></i> Resolve</button>
                                        </div>
                                    </td>
                                </tr>`;
                            tbody.innerHTML += row;
                        });
                    }
                }
            }
        }
    };
}

function toggleStackTraceView(id) {
    let el = document.getElementById(`stack-${id}`);
    if (el) {
        el.classList.toggle("d-none");
    }
}

function resolveSystemError(id) {
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=resolve_error", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: id }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === 'success') {
                initAdminErrors();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

// Full Edit/Delete Client Side Controllers

function editUserModalOpen(id, name, mobile, email, role, status) {
    document.getElementById("edit-user-id").value = id;
    document.getElementById("edit-user-name").value = name;
    document.getElementById("edit-user-mobile").value = mobile;
    document.getElementById("edit-user-email").value = (email === 'null' || email === 'undefined') ? '' : email;
    document.getElementById("edit-user-role").value = role;
    document.getElementById("edit-user-status").value = status;
    
    let modal = new bootstrap.Modal(document.getElementById('editUserModal'));
    modal.show();
}

function submitEditUser() {
    let id = document.getElementById("edit-user-id").value;
    let name = document.getElementById("edit-user-name").value.trim();
    let mobile = document.getElementById("edit-user-mobile").value.trim();
    let email = document.getElementById("edit-user-email").value.trim();
    let role = document.getElementById("edit-user-role").value;
    let status = document.getElementById("edit-user-status").value;

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=edit_user_full", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id, name, mobile, email, role, status }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let modalEl = document.getElementById('editUserModal');
                let modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
                initAdminUsers();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function deleteUser(userId) {
    if (!confirm("Are you sure you want to permanently delete this user? This will revoke all platform access.")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_user", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: userId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                initAdminUsers();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function editTeamModalOpen(id, name, captain, logo, played, wins, percentage) {
    document.getElementById("edit-team-id").value = id;
    document.getElementById("edit-team-name").value = name;
    document.getElementById("edit-team-captain").value = captain;
    document.getElementById("edit-team-logo").value = (logo === 'null' || logo === 'undefined') ? '' : logo;
    document.getElementById("edit-team-played").value = played;
    document.getElementById("edit-team-wins").value = wins;
    document.getElementById("edit-team-percentage").value = percentage;
    
    let modal = new bootstrap.Modal(document.getElementById('editTeamModal'));
    modal.show();
}

function submitEditTeam() {
    let id = document.getElementById("edit-team-id").value;
    let name = document.getElementById("edit-team-name").value.trim();
    let captain = document.getElementById("edit-team-captain").value.trim();
    let logo = document.getElementById("edit-team-logo").value.trim();
    let matches_played = document.getElementById("edit-team-played").value;
    let wins = document.getElementById("edit-team-wins").value;
    let win_percentage = document.getElementById("edit-team-percentage").value;

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=edit_team", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id, name, captain, logo, matches_played, wins, win_percentage }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let modalEl = document.getElementById('editTeamModal');
                let modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
                initAdminTeams();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function editMatchModalOpen(id, title, team1, team2, venue, status, winner, startTime) {
    document.getElementById("edit-match-id").value = id;
    document.getElementById("edit-match-title").value = title;
    document.getElementById("edit-match-team1").value = team1;
    document.getElementById("edit-match-team2").value = team2;
    document.getElementById("edit-match-venue").value = venue;
    document.getElementById("edit-match-status").value = status;
    document.getElementById("edit-match-winner").value = (winner === 'null' || winner === 'undefined') ? '' : winner;
    
    let formattedTime = "";
    if (startTime && startTime !== 'null' && startTime !== 'undefined') {
        let d = new Date(startTime);
        if (!isNaN(d.getTime())) {
            d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
            formattedTime = d.toISOString().slice(0, 16);
        } else {
            formattedTime = startTime.slice(0, 16);
        }
    }
    document.getElementById("edit-match-start-time").value = formattedTime;
    
    let modal = new bootstrap.Modal(document.getElementById('editMatchModal'));
    modal.show();
}

function submitEditMatch() {
    let id = document.getElementById("edit-match-id").value;
    let title = document.getElementById("edit-match-title").value.trim();
    let team1 = document.getElementById("edit-match-team1").value.trim();
    let team2 = document.getElementById("edit-match-team2").value.trim();
    let venue = document.getElementById("edit-match-venue").value.trim();
    let status = document.getElementById("edit-match-status").value;
    let winner = document.getElementById("edit-match-winner").value.trim();
    let start_time = document.getElementById("edit-match-start-time").value;

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=edit_match_full", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id, title, team1, team2, venue, status, winner, start_time }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let modalEl = document.getElementById('editMatchModal');
                let modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
                initAdminMatches();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function deleteMatch(matchId) {
    if (!confirm("Are you sure you want to permanently delete this match? This cannot be undone.")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_match", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: matchId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                initAdminMatches();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function editTournamentModalOpen(id, name, teamsCount, matchesCount, status) {
    document.getElementById("edit-tourn-id").value = id;
    document.getElementById("edit-tourn-name").value = name;
    document.getElementById("edit-tourn-teams").value = teamsCount;
    document.getElementById("edit-tourn-matches").value = matchesCount;
    document.getElementById("edit-tourn-status").value = status;
    
    let modal = new bootstrap.Modal(document.getElementById('editTournamentModal'));
    modal.show();
}

function submitEditTournament() {
    let id = document.getElementById("edit-tourn-id").value;
    let name = document.getElementById("edit-tourn-name").value.trim();
    let teams_count = document.getElementById("edit-tourn-teams").value;
    let matches_count = document.getElementById("edit-tourn-matches").value;
    let status = document.getElementById("edit-tourn-status").value;

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=edit_tournament", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id, name, teams_count, matches_count, status }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let modalEl = document.getElementById('editTournamentModal');
                let modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
                initAdminTournaments();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function deleteTournament(tournId) {
    if (!confirm("Are you sure you want to permanently delete this tournament?")) return;
    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=delete_tournament", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id: tournId }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                initAdminTournaments();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}

function editVenueModalOpen(id, name, location, status) {
    document.getElementById("edit-venue-id").value = id;
    document.getElementById("edit-venue-name-input").value = name;
    document.getElementById("edit-venue-location-input").value = location;
    document.getElementById("edit-venue-status-input").value = status;
    
    let modal = new bootstrap.Modal(document.getElementById('editVenueModal'));
    modal.show();
}

function submitEditVenue() {
    let id = document.getElementById("edit-venue-id").value;
    let name = document.getElementById("edit-venue-name-input").value.trim();
    let location = document.getElementById("edit-venue-location-input").value.trim();
    let status = document.getElementById("edit-venue-status-input").value;

    let xhr = new XMLHttpRequest();
    xhr.open("POST", "app/admin-api.php?action=edit_venue", true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(JSON.stringify({ id, name, location, status }));
    xhr.onreadystatechange = function() {
        if (xhr.readyState == 4 && xhr.status == 200) {
            let res = JSON.parse(xhr.responseText);
            if (res.status === "success") {
                let modalEl = document.getElementById('editVenueModal');
                let modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
                initAdminVenues();
            } else {
                alert("Error: " + res.message);
            }
        }
    };
}
