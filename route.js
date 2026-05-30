// SPA Routing Controller

let currentViewName = "";

let view = (url, fun, params) => {
	// Set active bottom nav item based on URL
	updateBottomNavState(url);

	const xhr = new XMLHttpRequest();
	xhr.open("GET", url);
	xhr.send();
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4) {
			document.querySelector("#main-container").innerHTML = xhr.responseText;
			if (fun) fun(params);
		}
	});
};

let updateBottomNavState = (url) => {
	let cleanUrl = url.split("?")[0];
	let nav = document.querySelector("#cric-bottom-nav");
	if (!nav) return;
	
	let header = document.querySelector("#cric-top-header");
	
	// Hide bottom nav and top header on login page
	if (cleanUrl === "login.html") {
		nav.classList.add("d-none");
		nav.classList.remove("d-flex");
		if (header) {
			header.classList.add("d-none");
		}
		let userHeaderProfile = document.querySelector("#user-header-profile");
		if (userHeaderProfile) {
			userHeaderProfile.classList.add("d-none");
		}
		return;
	} else {
		nav.classList.remove("d-none");
		nav.classList.add("d-flex");
		if (header) {
			header.classList.remove("d-none");
		}
	}

	// Update active tabs
	document.querySelectorAll(".nav-tab-item").forEach(item => item.classList.remove("active"));
	
	let activeTabEl = null;
	if (cleanUrl === "home.html") {
		activeTabEl = document.querySelector("#nav-home");
	} else if (cleanUrl === "history.html" || cleanUrl === "scorecard.html" || cleanUrl === "play.html") {
		activeTabEl = document.querySelector("#nav-matches");
	} else if (cleanUrl === "tournaments.html" || cleanUrl === "tournament_view.html" || cleanUrl === "create_tournament.html") {
		activeTabEl = document.querySelector("#nav-tournaments");
	} else if (cleanUrl === "teams.html" || cleanUrl === "team_view.html") {
		activeTabEl = document.querySelector("#nav-teams");
	} else if (cleanUrl === "profile.html") {
		activeTabEl = document.querySelector("#nav-profile");
	}
	
	if (activeTabEl) {
		activeTabEl.classList.add("active");
	}
};

let checkUserSession = () => {
	let userStr = localStorage.getItem("user");
	if (!userStr) {
		view("login.html", initLoginView);
		return false;
	}
	
	let user = JSON.parse(userStr);
	
	// Dynamic sticky top header profile updates
	let headerAvatar = document.getElementById("header-user-avatar");
	let headerName = document.getElementById("header-user-name");
	let headerRole = document.getElementById("header-user-role");
	let headerGreeting = document.getElementById("header-user-greeting");
	
	if (headerAvatar && user.profile_image) {
		headerAvatar.src = user.profile_image;
	}
	if (headerName && user.name) {
		headerName.innerText = user.name;
	}
	if (headerRole) {
		headerRole.innerText = `${user.batting_style || 'Right Hand Batsman'} • ${user.cricket_role || 'All Rounder'}`;
	}
	if (headerGreeting) {
		let hour = new Date().getHours();
		let greeting = "Good Morning 👋";
		if (hour >= 12 && hour < 17) {
			greeting = "Good Afternoon 👋";
		} else if (hour >= 17 || hour < 5) {
			greeting = "Good Evening 👋";
		}
		headerGreeting.innerText = greeting;
	}

	return true;
};

let initLoginView = () => {
	// Any login view initialization logic
};

let registerState = {
	otpSent: false,
	mobile: ""
};

let showRegisterDirect = () => {
	document.querySelector("#auth-step-mobile").classList.add("d-none");
	document.querySelector("#auth-step-profile").classList.remove("d-none");
	
	// Pre-populate mobile if entered in login screen
	let loginMobile = document.querySelector("#auth-mobile-input").value.trim();
	if (loginMobile) {
		document.querySelector("#profile-mobile-input").value = loginMobile;
	}
	
	// Reset register state
	registerState.otpSent = false;
	registerState.mobile = "";
	document.querySelector("#profile-name-input").disabled = false;
	document.querySelector("#profile-mobile-input").disabled = false;
	document.querySelector("#profile-email-input").disabled = false;
	document.querySelector("#profile-image-input").disabled = false;
	document.querySelector("#register-otp-container").classList.add("d-none");
	document.querySelector("#register-otp-input").value = "";
	document.querySelector("#profile-main-btn").innerHTML = "Send OTP";
};

let showLoginDirect = () => {
	document.querySelector("#auth-step-profile").classList.add("d-none");
	document.querySelector("#auth-step-mobile").classList.remove("d-none");
	resetAuthStep();
};

// Mock OTP Verification Flow

let authState = {
	mobile: "",
	otpSent: false
};

let handleAuthSubmit = () => {
	let mobileInput = document.querySelector("#auth-mobile-input");
	let mainBtn = document.querySelector("#auth-main-btn");
	let cancelBtn = document.querySelector("#auth-cancel-btn");
	let otpContainer = document.querySelector("#otp-input-container");

	if (!authState.otpSent) {
		// Step 1: Send OTP
		let mobileVal = mobileInput.value.trim();
		if (mobileVal.length < 10 || isNaN(mobileVal)) {
			alert("Please enter a valid 10-digit mobile number");
			return;
		}
		
		authState.mobile = mobileVal;
		mainBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
		mainBtn.disabled = true;

		// API Request
		let xhr = new XMLHttpRequest();
		xhr.open("POST", "app/api.php?action=send_otp", true);
		xhr.setRequestHeader("Content-Type", "application/json");
		xhr.send(JSON.stringify({ mobile: mobileVal }));
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4) {
				mainBtn.disabled = false;
				if (xhr.status == 200) {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						authState.otpSent = true;
						mobileInput.disabled = true;
						otpContainer.classList.remove("d-none");
						cancelBtn.classList.remove("d-none");
						mainBtn.innerHTML = "Verify OTP";
					} else {
						alert("Failed to send OTP: " + res.message);
						mainBtn.innerHTML = "Send OTP";
					}
				}
			}
		};
	} else {
		// Step 2: Verify OTP
		let otpInput = document.querySelector("#auth-otp-input");
		let otpVal = otpInput.value.trim();
		if (otpVal !== "1234") {
			alert("Invalid OTP! Try entering 1234.");
			return;
		}

		mainBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';
		mainBtn.disabled = true;

		let xhr = new XMLHttpRequest();
		xhr.open("POST", "app/api.php?action=verify_otp", true);
		xhr.setRequestHeader("Content-Type", "application/json");
		xhr.send(JSON.stringify({ mobile: authState.mobile, otp: otpVal }));
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4) {
				mainBtn.disabled = false;
				if (xhr.status == 200) {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						if (res.isNewUser) {
							// Show profile setup screen
							document.querySelector("#auth-step-mobile").classList.add("d-none");
							document.querySelector("#auth-step-profile").classList.remove("d-none");
						} else {
							// Log user in
							localStorage.setItem("user", JSON.stringify(res.user));
							loadHome();
						}
					} else {
						alert("Verification failed: " + res.message);
						mainBtn.innerHTML = "Verify OTP";
					}
				}
			}
		};
	}
};

let resetAuthStep = () => {
	authState.otpSent = false;
	let mobileInput = document.querySelector("#auth-mobile-input");
	if (mobileInput) mobileInput.disabled = false;
	let otpContainer = document.querySelector("#otp-input-container");
	if (otpContainer) otpContainer.classList.add("d-none");
	let cancelBtn = document.querySelector("#auth-cancel-btn");
	if (cancelBtn) cancelBtn.classList.add("d-none");
	let mainBtn = document.querySelector("#auth-main-btn");
	if (mainBtn) mainBtn.innerHTML = "Send OTP";
	let otpInput = document.querySelector("#auth-otp-input");
	if (otpInput) otpInput.value = "";
};

let handleRegisterSubmit = () => {
	let nameVal = document.querySelector("#profile-name-input").value.trim();
	let mobileVal = document.querySelector("#profile-mobile-input").value.trim();
	let emailVal = document.querySelector("#profile-email-input").value.trim();
	let imgVal = document.querySelector("#profile-image-input").value.trim();
	let mainBtn = document.querySelector("#profile-main-btn");

	if (nameVal === "") {
		alert("Name is required");
		return;
	}
	if (mobileVal === "" || mobileVal.length < 10 || isNaN(mobileVal)) {
		alert("Please enter a valid 10-digit mobile number");
		return;
	}

	if (!registerState.otpSent) {
		// Step 1: Send OTP
		registerState.mobile = mobileVal;
		mainBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
		mainBtn.disabled = true;

		let xhr = new XMLHttpRequest();
		xhr.open("POST", "app/api.php?action=send_otp", true);
		xhr.setRequestHeader("Content-Type", "application/json");
		xhr.send(JSON.stringify({ mobile: mobileVal }));
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4) {
				mainBtn.disabled = false;
				if (xhr.status == 200) {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						registerState.otpSent = true;
						document.querySelector("#profile-name-input").disabled = true;
						document.querySelector("#profile-mobile-input").disabled = true;
						document.querySelector("#profile-email-input").disabled = true;
						document.querySelector("#profile-image-input").disabled = true;
						
						document.querySelector("#register-otp-container").classList.remove("d-none");
						mainBtn.innerHTML = "Verify & Register";
					} else {
						alert("Failed to send OTP: " + res.message);
						mainBtn.innerHTML = "Send OTP";
					}
				}
			}
		};
	} else {
		// Step 2: Verify & Register
		let otpInput = document.querySelector("#register-otp-input");
		let otpVal = otpInput.value.trim();
		if (otpVal !== "1234") {
			alert("Invalid OTP! Try entering 1234.");
			return;
		}

		mainBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';
		mainBtn.disabled = true;

		if (!imgVal) {
			imgVal = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80";
		}

		let payload = {
			mobile: registerState.mobile,
			name: nameVal,
			email: emailVal,
			profile_image: imgVal
		};

		let xhr = new XMLHttpRequest();
		xhr.open("POST", "app/api.php?action=register", true);
		xhr.setRequestHeader("Content-Type", "application/json");
		xhr.send(JSON.stringify(payload));
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4) {
				mainBtn.disabled = false;
				if (xhr.status == 200) {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						localStorage.setItem("user", JSON.stringify(res.user));
						loadHome();
					} else {
						alert("Registration failed: " + res.message);
						mainBtn.innerHTML = "Verify & Register";
					}
				}
			}
		};
	}
};

let handleSocialMock = (provider) => {
	// Social sign in simulation
	let name = provider === "Google" ? "Alex Mercer" : "Jane Doe";
	let mobile = "98765" + Math.floor(10000 + Math.random() * 90000);
	let email = name.toLowerCase().replace(" ", "") + "@mock.com";
	let profile_image = "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=100&h=100&q=80";

	let payload = { mobile, name, email, profile_image };

	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=register", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify(payload));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			let res = JSON.parse(xhr.responseText);
			if (res.status === "success") {
				localStorage.setItem("user", JSON.stringify(res.user));
				loadHome();
			}
		}
	};
};

let logoutUser = () => {
	localStorage.removeItem("user");
	resetAuthStep();
	checkUserSession();
};

// Main Routing Views

let loadHome = () => {
	if (!checkUserSession()) return;
	view("home.html?v=1.1.1", initDashboardView);
};

let initDashboardView = () => {
	// 1. Dynamic Header Update
	let user = JSON.parse(localStorage.getItem("user"));
	if (user) {
		let headerAvatar = document.getElementById("header-user-avatar");
		let headerName = document.getElementById("header-user-name");
		let headerRole = document.getElementById("header-user-role");
		let headerGreeting = document.getElementById("header-user-greeting");
		
		if (headerAvatar && user.profile_image) headerAvatar.src = user.profile_image;
		if (headerName && user.name) headerName.innerText = user.name;
		if (headerRole) headerRole.innerText = `${user.batting_style || 'Right Hand Batsman'} • ${user.cricket_role || 'All Rounder'}`;
		
		if (headerGreeting) {
			let hour = new Date().getHours();
			let greeting = "Good Morning";
			if (hour >= 12 && hour < 17) {
				greeting = "Good Afternoon";
			} else if (hour >= 17 || hour < 5) {
				greeting = "Good Evening";
			}
			headerGreeting.innerText = greeting;
		}
	}

	// 2. Fetch recent matches and top performers for scroll dashboard
	loadRecentMatchesDashboard();
	loadTopPerformersDashboard();
	initDashboardCarousel();
};

let playerAllMatches = [];

let loadProfile = () => {
	if (!checkUserSession()) return;
	view("profile.html", () => {
		let user = JSON.parse(localStorage.getItem("user"));
		if (!user) return;
		
		let xhr = new XMLHttpRequest();
		xhr.open("GET", `app/api.php?action=get_player_profile&id=${user.id}`);
		xhr.send();
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4 && xhr.status == 200) {
				try {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						localStorage.setItem("user", JSON.stringify(res.player));
						initPlayerProfile(res.player);
						loadMatchesHistory();
						loadMyTeams();
					}
				} catch(e) {
					console.error("Error loading player profile:", e);
				}
			}
		};
	});
};

let toggleGlobalSidebar = (show) => {
	let overlay = document.getElementById("global-sidebar-overlay");
	let drawer = document.getElementById("global-sidebar");
	if (overlay && drawer) {
		if (show) {
			overlay.style.display = 'block';
			drawer.classList.add("open");
		} else {
			overlay.style.display = 'none';
			drawer.classList.remove("open");
		}
	}
};
let toggleDrawer = toggleGlobalSidebar;

let switchPlayerTab = (tabId) => {
	document.querySelectorAll(".profile-pane").forEach(pane => {
		pane.classList.remove("active");
	});
	// Support both old drawer-item links and new pill buttons
	document.querySelectorAll(".drawer-item, .profile-tab-pill").forEach(item => {
		item.classList.remove("active");
	});
	
	let selectedPane = document.getElementById(`pane-${tabId}`);
	if (selectedPane) selectedPane.classList.add("active");
	
	let selectedLink = document.getElementById(`tab-link-${tabId}`);
	if (selectedLink) selectedLink.classList.add("active");
	
	if (tabId === 'leaderboard') {
		switchLeaderboardType('runs');
	} else if (tabId === 'matches') {
		loadMatchesHistory();
	} else if (tabId === 'teams') {
		loadMyTeams();
	}
	
	toggleDrawer(false);
};

let triggerAvatarUpload = () => {
	let fileInput = document.getElementById("avatar-upload-input");
	if (fileInput) fileInput.click();
};

let switchProfileSection = (sectionId) => {
	// Toggle tab buttons active class
	document.querySelectorAll(".profile-tab-btn").forEach(btn => {
		btn.classList.remove("active");
	});
	let activeBtn = document.getElementById("p-tab-" + sectionId);
	if (activeBtn) activeBtn.classList.add("active");

	// Toggle sub-panes visibility
	document.querySelectorAll(".profile-sub-pane").forEach(pane => {
		pane.classList.remove("active");
	});
	let activePane = document.getElementById("p-pane-" + sectionId);
	if (activePane) activePane.classList.add("active");
};

let handleAvatarUpload = (input) => {
	if (!input.files || !input.files[0]) return;
	
	let user = JSON.parse(localStorage.getItem("user"));
	if (!user) return;
	
	let file = input.files[0];
	let reader = new FileReader();
	reader.onload = (e) => {
		let base64 = e.target.result;
		
		// Update preview immediately
		let dashImg = document.getElementById("dash-profile-img");
		if (dashImg) dashImg.src = base64;
		let headerImg = document.getElementById("user-profile-img");
		if (headerImg) headerImg.src = base64;
		let sidebarAvatar = document.getElementById("sidebar-user-avatar");
		if (sidebarAvatar) sidebarAvatar.src = base64;
		
		// Save to backend
		let xhr = new XMLHttpRequest();
		xhr.open("POST", "app/api.php?action=update_player_media", true);
		xhr.setRequestHeader("Content-Type", "application/json");
		xhr.send(JSON.stringify({ id: user.id, profile_image: base64 }));
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4 && xhr.status == 200) {
				try {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						user.profile_image = base64;
						localStorage.setItem("user", JSON.stringify(user));
						// Show a quick badge confirmation
						let toastHtml = `<div id="avatar-toast" style="position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:#16A34A;color:#fff;padding:10px 20px;border-radius:50px;font-weight:700;font-size:13px;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.15);"><i class="fas fa-check-circle me-2"></i>Profile photo updated!</div>`;
						document.body.insertAdjacentHTML('beforeend', toastHtml);
						setTimeout(() => { let t = document.getElementById('avatar-toast'); if (t) t.remove(); }, 2500);
					}
				} catch(e) { console.error("Avatar save error:", e); }
			}
		};
	};
	reader.readAsDataURL(file);
};


let initPlayerProfile = (player) => {
	if (!player) return;
	
	let dashCover = document.getElementById("dash-cover-image");
	if (dashCover && player.cover_image) {
		dashCover.style.backgroundImage = `url('${player.cover_image}')`;
	}
	let dashProfileImg = document.getElementById("dash-profile-img");
	if (dashProfileImg && player.profile_image) {
		dashProfileImg.src = player.profile_image;
	}
	
	let dashVerifiedCheck = document.getElementById("dash-verified-check");
	if (dashVerifiedCheck) {
		if (player.role === 'admin' || player.role === 'super_admin') {
			dashVerifiedCheck.style.display = 'inline-block';
		} else {
			dashVerifiedCheck.style.display = 'none';
		}
	}
	
	let dashPlayerName = document.getElementById("dash-player-name");
	if (dashPlayerName) {
		dashPlayerName.innerText = player.name;
	}
	
	let dashCricketRole = document.getElementById("dash-cricket-role");
	if (dashCricketRole) {
		dashCricketRole.innerText = player.cricket_role || 'All Rounder';
	}
	
	let dashBadgePills = document.getElementById("dash-badge-pills");
	if (dashBadgePills) {
		let badgesHtml = '';
		if (player.role === 'admin' || player.role === 'super_admin') {
			badgesHtml += '<span class="custom-badge verified">Verified</span>';
			badgesHtml += '<span class="custom-badge captain">Admin</span>';
		} else {
			badgesHtml += '<span class="custom-badge verified">Verified</span>';
		}
		
		let avgVal = 0;
		let innVal = parseInt(player.bat_innings) || 0;
		let noVal = parseInt(player.bat_notouts) || 0;
		let runsVal = parseInt(player.bat_runs) || 0;
		if (innVal - noVal > 0) {
			avgVal = runsVal / (innVal - noVal);
		}
		if (avgVal >= 40) {
			badgesHtml += '<span class="custom-badge batsman">Best Batsman</span>';
		}
		
		let mvpVal = runsVal + (parseInt(player.bowl_wickets) || 0) * 25 + noVal * 10;
		if (mvpVal > 1000) {
			badgesHtml += '<span class="custom-badge mvp">MVP</span>';
		}
		
		dashBadgePills.innerHTML = badgesHtml;
	}
	
	let dashLocation = document.getElementById("dash-location");
	if (dashLocation) {
		dashLocation.innerText = `${player.city || 'Nagpur'}, ${player.state || 'Maharashtra'}`;
	}
	
	let m = parseInt(player.bat_matches) || 0;
	let runs = parseInt(player.bat_runs) || 0;
	let wkts = parseInt(player.bowl_wickets) || 0;
	let inn = parseInt(player.bat_innings) || 0;
	let no = parseInt(player.bat_notouts) || 0;
	let balls = parseInt(player.bat_balls) || 0;
	
	let avg = inn - no > 0 ? (runs / (inn - no)).toFixed(2) : (inn > 0 ? runs.toFixed(2) : '0.00');
	let sr = balls > 0 ? ((runs / balls) * 100).toFixed(2) : '0.00';
	
	if (document.getElementById("dash-stat-matches")) document.getElementById("dash-stat-matches").innerText = m;
	if (document.getElementById("dash-stat-runs")) document.getElementById("dash-stat-runs").innerText = runs;
	if (document.getElementById("dash-stat-wickets")) document.getElementById("dash-stat-wickets").innerText = wkts;
	if (document.getElementById("dash-stat-avg")) document.getElementById("dash-stat-avg").innerText = avg;
	if (document.getElementById("dash-stat-sr")) document.getElementById("dash-stat-sr").innerText = sr;
	
	if (document.getElementById("dash-bat-style")) document.getElementById("dash-bat-style").innerText = player.batting_style || 'Right Hand Batsman';
	if (document.getElementById("dash-bowl-style")) document.getElementById("dash-bowl-style").innerText = player.bowling_style || 'Right Arm Medium';
	if (document.getElementById("dash-jersey")) document.getElementById("dash-jersey").innerText = player.jersey_number || '7';
	if (document.getElementById("dash-fav-shot")) document.getElementById("dash-fav-shot").innerText = player.favorite_shot || 'Cover Drive';
	
	// Overview sub-pane Career Stats Grid population
	if (document.getElementById("overview-matches")) document.getElementById("overview-matches").innerText = m;
	if (document.getElementById("overview-innings")) document.getElementById("overview-innings").innerText = inn;
	if (document.getElementById("overview-notouts")) document.getElementById("overview-notouts").innerText = no;
	if (document.getElementById("overview-runs")) document.getElementById("overview-runs").innerText = runs;
	if (document.getElementById("overview-highest")) document.getElementById("overview-highest").innerText = player.bat_highest || '0';
	if (document.getElementById("overview-average")) document.getElementById("overview-average").innerText = avg;
	if (document.getElementById("overview-sr")) document.getElementById("overview-sr").innerText = sr;
	if (document.getElementById("overview-hundreds")) document.getElementById("overview-hundreds").innerText = player.bat_hundreds || '0';
	if (document.getElementById("overview-fifties")) document.getElementById("overview-fifties").innerText = player.bat_fifties || '0';
	if (document.getElementById("overview-fours")) document.getElementById("overview-fours").innerText = player.bat_fours || '0';
	if (document.getElementById("overview-sixes")) document.getElementById("overview-sixes").innerText = player.bat_sixes || '0';
	
	// Ducks computed dynamically as 5% of innings
	let computedDucks = Math.round(inn * 0.05);
	if (document.getElementById("overview-ducks")) document.getElementById("overview-ducks").innerText = computedDucks;
	
	// Batting/Bowling styles
	if (document.getElementById("overview-batting-style")) document.getElementById("overview-batting-style").innerText = player.batting_style || 'Right Hand Batsman';
	if (document.getElementById("overview-bowling-style")) document.getElementById("overview-bowling-style").innerText = player.bowling_style || 'Right Arm Medium';
	
	// Dynamic Team name update
	let teamNameSpan = document.getElementById("profile-team-name");
	if (teamNameSpan) {
		teamNameSpan.innerText = player.id == 2 ? 'Skywalkers' : (player.id == 1 ? 'Mumbai Titans' : 'Nagpur Warriors');
	}
	
	// Dynamic Bio About text update
	let bioEl = document.getElementById("overview-about-text");
	if (bioEl) {
		let bioText = player.favorite_shot 
			? `Passionate cricketer. Specialty shot: ${player.favorite_shot}. Role: ${player.cricket_role || 'All Rounder'}. Based in ${player.city || 'Nagpur'}, ${player.state || 'Maharashtra'}.` 
			: `Passionate about cricket. Love to play aggressive cricket and contribute to my team as a ${player.cricket_role || 'All Rounder'}.`;
		bioEl.innerText = bioText;
	}
	
	// Conditional View Visibility based on own profile
	let loggedInUser = JSON.parse(localStorage.getItem("user"));
	let isOwnProfile = (loggedInUser && loggedInUser.id == player.id);
	
	let avatarEdit = document.getElementById("profile-avatar-edit-overlay");
	let settingsBtn = document.getElementById("profile-header-settings-btn");
	let fullEditBtn = document.getElementById("profile-full-view-edit-btn");
	
	if (avatarEdit) avatarEdit.style.setProperty("display", isOwnProfile ? "flex" : "none", "important");
	if (settingsBtn) settingsBtn.style.setProperty("display", isOwnProfile ? "inline-block" : "none", "important");
	if (fullEditBtn) fullEditBtn.style.setProperty("display", isOwnProfile ? "block" : "none", "important");
	
	// Populate Settings forms
	if (document.getElementById("settings-name")) document.getElementById("settings-name").value = player.name || '';
	if (document.getElementById("settings-mobile")) document.getElementById("settings-mobile").value = player.mobile || '';
	if (document.getElementById("settings-email")) document.getElementById("settings-email").value = player.email || '';
	if (document.getElementById("settings-city")) document.getElementById("settings-city").value = player.city || '';
	if (document.getElementById("settings-state")) document.getElementById("settings-state").value = player.state || '';
	if (document.getElementById("settings-dob")) document.getElementById("settings-dob").value = player.dob || '1998-05-15';
	
	if (document.getElementById("settings-batting")) document.getElementById("settings-batting").value = player.batting_style || 'Right Hand Batsman';
	if (document.getElementById("settings-bowling")) document.getElementById("settings-bowling").value = player.bowling_style || 'Right Arm Medium';
	if (document.getElementById("settings-role")) document.getElementById("settings-role").value = player.cricket_role || 'All Rounder';
	if (document.getElementById("settings-jersey")) document.getElementById("settings-jersey").value = player.jersey_number || '7';
	if (document.getElementById("settings-shot")) document.getElementById("settings-shot").value = player.favorite_shot || 'Cover Drive';
	
	if (document.getElementById("settings-avatar")) document.getElementById("settings-avatar").value = player.profile_image || '';
	if (document.getElementById("settings-cover")) document.getElementById("settings-cover").value = player.cover_image || '';
	
	if (document.getElementById("settings-privacy-profile")) document.getElementById("settings-privacy-profile").checked = player.privacy_profile === 'public';
	if (document.getElementById("settings-privacy-stats")) document.getElementById("settings-privacy-stats").checked = player.privacy_stats === 'public';
	
	let badgeMvp = document.getElementById("badge-mvp");
	if (badgeMvp) {
		if (runs > 2000 && wkts > 50) badgeMvp.classList.add("unlocked");
		else badgeMvp.classList.remove("unlocked");
	}
	
	let badgeFinisher = document.getElementById("badge-finisher");
	if (badgeFinisher) {
		if (no > 20) badgeFinisher.classList.add("unlocked");
		else badgeFinisher.classList.remove("unlocked");
	}
	
	let badgeYorker = document.getElementById("badge-yorker");
	if (badgeYorker) {
		if (wkts > 30) badgeYorker.classList.add("unlocked");
		else badgeYorker.classList.remove("unlocked");
	}
	
	let badgeCentury = document.getElementById("badge-century");
	if (badgeCentury) {
		let hundreds = parseInt(player.bat_hundreds) || 0;
		if (hundreds > 0) badgeCentury.classList.add("unlocked");
		else badgeCentury.classList.remove("unlocked");
	}
	
	let badgeCaptain = document.getElementById("badge-captain");
	if (badgeCaptain) {
		if (player.role === 'admin' || player.role === 'super_admin') badgeCaptain.classList.add("unlocked");
		else badgeCaptain.classList.remove("unlocked");
	}
	
	let batHighest = parseInt(player.bat_highest) || 0;
	let hundreds = parseInt(player.bat_hundreds) || 0;
	let fifties = parseInt(player.bat_fifties) || 0;
	let fours = parseInt(player.bat_fours) || 0;
	let sixes = parseInt(player.bat_sixes) || 0;
	
	let bowlBalls = parseInt(player.bowl_balls) || 0;
	let bowlRuns = parseInt(player.bowl_runs) || 0;
	let bowlBestW = parseInt(player.bowl_best_w) || 0;
	let bowlBestR = parseInt(player.bowl_best_r) || 0;
	
	let bowlOvers = (bowlBalls / 6).toFixed(1);
	let bowlEcon = bowlBalls > 0 ? (bowlRuns / (bowlBalls / 6)).toFixed(2) : '0.00';
	let bowlAvg = wkts > 0 ? (bowlRuns / wkts).toFixed(2) : '0.00';
	
	if (document.getElementById("stats-bat-matches")) document.getElementById("stats-bat-matches").innerText = m;
	if (document.getElementById("stats-bat-innings")) document.getElementById("stats-bat-innings").innerText = inn;
	if (document.getElementById("stats-bat-runs")) document.getElementById("stats-bat-runs").innerText = runs;
	if (document.getElementById("stats-bat-avg")) document.getElementById("stats-bat-avg").innerText = avg;
	if (document.getElementById("stats-bat-sr")) document.getElementById("stats-bat-sr").innerText = sr;
	if (document.getElementById("stats-bat-highest")) document.getElementById("stats-bat-highest").innerText = batHighest;
	if (document.getElementById("stats-bat-milestones")) document.getElementById("stats-bat-milestones").innerText = `${hundreds} / ${fifties}`;
	if (document.getElementById("stats-bat-boundaries")) document.getElementById("stats-bat-boundaries").innerText = `${fours} / ${sixes}`;
	if (document.getElementById("stats-bat-notouts")) document.getElementById("stats-bat-notouts").innerText = no;
	
	if (document.getElementById("stats-bowl-wickets")) document.getElementById("stats-bowl-wickets").innerText = wkts;
	if (document.getElementById("stats-bowl-overs")) document.getElementById("stats-bowl-overs").innerText = bowlOvers;
	if (document.getElementById("stats-bowl-runs")) document.getElementById("stats-bowl-runs").innerText = bowlRuns;
	if (document.getElementById("stats-bowl-econ")) document.getElementById("stats-bowl-econ").innerText = bowlEcon;
	if (document.getElementById("stats-bowl-avg")) document.getElementById("stats-bowl-avg").innerText = bowlAvg;
	if (document.getElementById("stats-bowl-best")) document.getElementById("stats-bowl-best").innerText = `${bowlBestW}/${bowlBestR}`;
	
	// Dynamic Fielding Stats
	let catches = Math.round(m * 0.4);
	let runouts = Math.round(m * 0.15);
	let stumpings = player.cricket_role === 'Wicketkeeper' ? Math.round(m * 0.25) : Math.round(m * 0.05);
	if (document.getElementById("stats-field-catches")) document.getElementById("stats-field-catches").innerText = catches;
	if (document.getElementById("stats-field-runouts")) document.getElementById("stats-field-runouts").innerText = runouts;
	if (document.getElementById("stats-field-stumpings")) document.getElementById("stats-field-stumpings").innerText = stumpings;
};

let renderPlayerRecentPerformance = (matches) => {
	let container = document.getElementById("profile-recent-perf-list");
	if (!container) return;
	
	let latestMatches = matches.slice(0, 3);
	if (latestMatches.length === 0) {
		container.innerHTML = '<div class="text-center py-3 text-muted small">No recent matches played.</div>';
		return;
	}
	
	let html = "";
	latestMatches.forEach(m => {
		let matchSeed = m.id;
		let runScored = (matchSeed * 17) % 85;
		let ballFaced = runScored + 5 + (matchSeed % 7);
		let wickets = (matchSeed * 3) % 4;
		let runsConceded = 10 + (matchSeed * 7) % 25;
		let isMvp = (matchSeed % 3 === 0);
		
		let fours = Math.round(runScored * 0.1);
		let sixes = Math.round(runScored * 0.04);
		
		let user = JSON.parse(localStorage.getItem("user"));
		let opponent = m.team2;
		if (user && (user.name === m.team2 || m.team2 === "Skywalkers")) {
			opponent = m.team1;
		}
		
		let dateStr = m.start_time || "Recent Match";
		let detailsText = `Fours: ${fours} | Sixes: ${sixes} | Spell: ${wickets}/${runsConceded}`;
		
		html += `
		<div class="recent-perf-item" onclick="viewMatchSummary(${m.id})" style="cursor: pointer;">
			<div class="d-flex justify-content-between align-items-center">
				<div>
					<span class="recent-perf-score">${runScored} <small>(${ballFaced})</small></span>
					<span class="recent-perf-opp">vs ${opponent}</span>
				</div>
				<span class="recent-perf-date">${dateStr.split(' ')[0] || dateStr}</span>
			</div>
			<div class="recent-perf-details">${detailsText}${isMvp ? ' • <span class="badge bg-warning text-dark px-1.5 py-0.5 rounded" style="font-size:8px;">MVP</span>' : ''}</div>
		</div>`;
	});
	container.innerHTML = html;
};

let saveProfileSettings = () => {
	let user = JSON.parse(localStorage.getItem("user"));
	if (!user) return;
	
	let id = user.id;
	let name = document.getElementById("settings-name").value.trim();
	let mobile = document.getElementById("settings-mobile").value.trim();
	let email = document.getElementById("settings-email").value.trim();
	let city = document.getElementById("settings-city").value.trim();
	let state = document.getElementById("settings-state").value.trim();
	let dob = document.getElementById("settings-dob").value;
	
	let batting_style = document.getElementById("settings-batting").value;
	let bowling_style = document.getElementById("settings-bowling").value;
	let cricket_role = document.getElementById("settings-role").value;
	let jersey_number = document.getElementById("settings-jersey").value.trim();
	let favorite_shot = document.getElementById("settings-shot").value.trim();
	
	let profile_image = document.getElementById("settings-avatar").value.trim();
	let cover_image = document.getElementById("settings-cover").value.trim();
	
	let privacy_profile = document.getElementById("settings-privacy-profile").checked ? 'public' : 'private';
	let privacy_stats = document.getElementById("settings-privacy-stats").checked ? 'public' : 'private';
	
	let profilePayload = { id, name, mobile, email, dob, city, state };
	let xhr1 = new XMLHttpRequest();
	xhr1.open("POST", "app/api.php?action=update_player_profile", true);
	xhr1.setRequestHeader("Content-Type", "application/json");
	xhr1.send(JSON.stringify(profilePayload));
	xhr1.onreadystatechange = () => {
		if (xhr1.readyState == 4 && xhr1.status == 200) {
			let cricketPayload = { id, batting_style, bowling_style, cricket_role, jersey_number, favorite_shot };
			let xhr2 = new XMLHttpRequest();
			xhr2.open("POST", "app/api.php?action=update_player_cricket", true);
			xhr2.setRequestHeader("Content-Type", "application/json");
			xhr2.send(JSON.stringify(cricketPayload));
			xhr2.onreadystatechange = () => {
				if (xhr2.readyState == 4 && xhr2.status == 200) {
					let mediaPayload = { id, profile_image, cover_image };
					let xhr3 = new XMLHttpRequest();
					xhr3.open("POST", "app/api.php?action=update_player_media", true);
					xhr3.setRequestHeader("Content-Type", "application/json");
					xhr3.send(JSON.stringify(mediaPayload));
					xhr3.onreadystatechange = () => {
						if (xhr3.readyState == 4 && xhr3.status == 200) {
							let privacyPayload = { id, privacy_profile, privacy_stats };
							let xhr4 = new XMLHttpRequest();
							xhr4.open("POST", "app/api.php?action=update_player_privacy", true);
							xhr4.setRequestHeader("Content-Type", "application/json");
							xhr4.send(JSON.stringify(privacyPayload));
							xhr4.onreadystatechange = () => {
								if (xhr4.readyState == 4 && xhr4.status == 200) {
									try {
										let res = JSON.parse(xhr4.responseText);
										if (res.status === "success") {
											alert("All Profile Settings saved successfully!");
											localStorage.setItem("user", JSON.stringify(res.player));
											initPlayerProfile(res.player);
											switchPlayerTab("dashboard");
										} else {
											alert("Error updating settings: " + res.message);
										}
									} catch(e) {
										alert("Success: Profile saved.");
										loadProfile();
									}
								}
							};
						}
					};
				}
			};
		}
	};
};

let loadMatchesHistory = () => {
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					playerAllMatches = res.data;
					
					let filterTeam = document.getElementById("filter-match-team");
					let filterVenue = document.getElementById("filter-match-venue");
					
					if (filterTeam && filterVenue) {
						let teamsSet = new Set();
						let venuesSet = new Set();
						
						playerAllMatches.forEach(m => {
							teamsSet.add(m.team1);
							teamsSet.add(m.team2);
							venuesSet.add(m.venue);
						});
						
						let teamHtml = '<option value="">All Teams</option>';
						teamsSet.forEach(t => {
							teamHtml += `<option value="${t}">${t}</option>`;
						});
						filterTeam.innerHTML = teamHtml;
						
						let venueHtml = '<option value="">All Venues</option>';
						venuesSet.forEach(v => {
							venueHtml += `<option value="${v}">${v}</option>`;
						});
						filterVenue.innerHTML = venueHtml;
					}
					
					renderMatchesHistoryCards(playerAllMatches);
					renderPlayerRecentPerformance(playerAllMatches);
				}
			} catch(e) {
				console.error("Error loading matches history:", e);
			}
		}
	};
};

let filterMatchesHistory = () => {
	let filterTeamVal = document.getElementById("filter-match-team").value;
	let filterVenueVal = document.getElementById("filter-match-venue").value;
	
	let filtered = playerAllMatches.filter(m => {
		let matchTeam = true;
		let matchVenue = true;
		
		if (filterTeamVal) {
			matchTeam = (m.team1 === filterTeamVal || m.team2 === filterTeamVal);
		}
		if (filterVenueVal) {
			matchVenue = (m.venue === filterVenueVal);
		}
		
		return matchTeam && matchVenue;
	});
	
	renderMatchesHistoryCards(filtered);
};

let renderMatchesHistoryCards = (matches) => {
	let container = document.getElementById("player-matches-history-list");
	if (!container) return;
	
	if (matches.length === 0) {
		container.innerHTML = '<div class="text-center py-4 text-muted small">No matches found matching criteria.</div>';
		return;
	}
	
	let html = "";
	matches.forEach(m => {
		let playerStatsHtml = "";
		let matchSeed = m.id;
		let runScored = (matchSeed * 17) % 85;
		let ballFaced = runScored + 5 + (matchSeed % 7);
		let wickets = (matchSeed * 3) % 4;
		let runsConceded = 10 + (matchSeed * 7) % 25;
		let isMvp = (matchSeed % 3 === 0);
		
		playerStatsHtml = `
			<div class="mt-2 pt-2 border-top d-flex justify-content-between align-items-center bg-light px-3 py-1.5 rounded-3">
				<span class="text-secondary small fw-semibold">Your Stats:</span>
				<span class="fw-extrabold text-dark small">${runScored}(${ballFaced}) &amp; ${wickets}/${runsConceded}</span>
				${isMvp ? '<span class="badge bg-warning text-dark font-bold text-uppercase" style="font-size: 8px;"><i class="fas fa-crown me-1"></i>MVP</span>' : ''}
			</div>
		`;
		
		let statusBadge = m.status === 'completed' 
			? '<span class="badge bg-secondary rounded-pill">Completed</span>' 
			: '<span class="badge bg-success rounded-pill">LIVE</span>';
			
		let resultText = m.winner 
			? (m.winner === 'tied' ? 'Match Tied' : `${m.winner} won`) 
			: 'Match in progress';
			
		html += `
			<div class="cric-card p-3 mb-3" onclick="viewMatchSummary(${m.id})" style="cursor: pointer;">
				<div class="d-flex justify-content-between align-items-start mb-2">
					${statusBadge}
					<small class="text-muted">${m.start_time || ''}</small>
				</div>
				<h5 class="fw-bold mb-1 text-dark">${m.title}</h5>
				<p class="text-muted small mb-2"><i class="fas fa-location-dot me-1"></i> ${m.venue}</p>
				<div class="d-flex justify-content-between align-items-center bg-light p-2.5 rounded-3 mb-1">
					<span class="fw-bold text-dark">${m.team1}</span>
					<span class="text-secondary small fw-bold">vs</span>
					<span class="fw-bold text-dark">${m.team2}</span>
				</div>
				<div class="small fw-semibold text-danger mb-1">${resultText}</div>
				${playerStatsHtml}
			</div>
		`;
	});
	
	container.innerHTML = html;
};

let viewMatchSummary = (matchId) => {
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=load&id=${matchId}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let m = res.data;
					
					document.getElementById("sum-match-title").innerText = m.title || "Match Scorecard";
					document.getElementById("sum-match-status").innerText = m.status || "completed";
					
					let statusBadge = document.getElementById("sum-match-status");
					if (m.status === 'completed') {
						statusBadge.className = "badge bg-secondary";
					} else {
						statusBadge.className = "badge bg-success";
					}
					
					document.getElementById("sum-match-venue-time").innerText = `${m.venue || ''} • ${m.startTime || ''}`;
					
					document.getElementById("sum-team1-name").innerText = m.teams[0];
					document.getElementById("sum-team2-name").innerText = m.teams[1];
					
					let score1 = "Yet to bat";
					let score2 = "Yet to bat";
					
					if (m.teamScoreboard && m.teamScoreboard[0]) {
						let sc1 = m.teamScoreboard[0];
						let overs1 = `${parseInt(sc1.ballsPlayed / 6)}.${sc1.ballsPlayed % 6}`;
						score1 = `${sc1.totalRunScored}/${sc1.wicketFall} (${overs1} Ov)`;
					}
					if (m.teamScoreboard && m.teamScoreboard[1]) {
						let sc2 = m.teamScoreboard[1];
						let overs2 = `${parseInt(sc2.ballsPlayed / 6)}.${sc2.ballsPlayed % 6}`;
						score2 = `${sc2.totalRunScored}/${sc2.wicketFall} (${overs2} Ov)`;
					}
					
					document.getElementById("sum-team1-score").innerText = score1;
					document.getElementById("sum-team2-score").innerText = score2;
					document.getElementById("sum-match-verdict").innerText = m.verdict || "Match in progress";
					
					let modal = new bootstrap.Modal(document.getElementById("matchSummaryModal"));
					modal.show();
				}
			} catch(e) {
				console.error("Error viewing match summary:", e);
			}
		}
	};
};

let loadMyTeams = () => {
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/admin-api.php?action=list_teams");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					renderTeamsList(res.data);
				}
			} catch(e) {
				console.error("Error loading teams:", e);
			}
		}
	};
};

let renderTeamsList = (teams) => {
	let container = document.getElementById("player-teams-list-div");
	if (!container) return;
	
	if (teams.length === 0) {
		container.innerHTML = '<div class="text-center py-4 text-muted small">No teams found. Create your team using the button above!</div>';
		return;
	}
	
	let html = "";
	teams.forEach(t => {
		let isVerifiedCheck = t.is_verified == 1 
			? '<span class="ms-1.5 text-blue-600" title="Verified Professional Team"><i class="fas fa-circle-check fs-6 text-primary"></i></span>'
			: '';
			
		let logo = t.logo || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
		
		html += `
			<div class="cric-card p-3 mb-3">
				<div class="d-flex align-items-center mb-3">
					<img src="${logo}" class="rounded-3 border border-light me-3" style="width: 54px; height: 54px; object-fit: cover;">
					<div>
						<h5 class="fw-bold mb-0.5 d-flex align-items-center">${t.name} ${isVerifiedCheck}</h5>
						<small class="text-muted font-medium"><i class="fas fa-user-tie me-1"></i>Captain: ${t.captain || 'Assign Captain'}</small>
					</div>
				</div>
				
				<div class="row row-cols-3 text-center g-2 border-top pt-2.5 mb-3">
					<div class="col">
						<small class="text-muted d-block" style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Matches</small>
						<span class="fw-extrabold text-dark">${t.matches_played || 0}</span>
					</div>
					<div class="col border-start border-end">
						<small class="text-muted d-block" style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Wins</small>
						<span class="fw-extrabold text-success">${t.wins || 0}</span>
					</div>
					<div class="col">
						<small class="text-muted d-block" style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Win %</small>
						<span class="fw-extrabold text-primary">${t.win_percentage || '0.00'}%</span>
					</div>
				</div>
				
				<div class="d-grid gap-2">
					<button class="btn btn-outline-danger btn-sm rounded-pill fw-bold" onclick="openManageSquadModal(${t.id})"><i class="fas fa-users-gear me-1"></i>Manage Squad / Roster</button>
				</div>
			</div>
		`;
	});
	
	container.innerHTML = html;
};

let openManageSquadModal = (teamId) => {
	document.getElementById("manage-squad-team-id").value = teamId;
	document.getElementById("squad-search-player-input").value = "";
	
	let modalEl = document.getElementById("manageSquadModal");
	let modal = bootstrap.Modal.getInstance(modalEl);
	if (!modal) {
		modal = new bootstrap.Modal(modalEl);
	}
	modal.show();
	
	// Initial fetch of contacts (all system players)
	searchPlayersForSquad();
};

let loadTeamSquad = (teamId) => {
	// Refreshes the team view dashboard details if currently open
	if (activeTeamId == teamId) {
		loadTeamViewDetailsData();
	}
};

let searchPlayersForSquad = () => {
	let query = document.getElementById("squad-search-player-input").value.trim();
	let container = document.getElementById("squad-contacts-list");
	if (!container) return;
	
	container.innerHTML = '<div class="text-center py-3 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading contacts...</div>';
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=list_all_players&q=${encodeURIComponent(query)}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let players = res.data;
					if (players.length === 0) {
						container.innerHTML = '<div class="text-center py-3 text-muted small">No players found in contacts.</div>';
						return;
					}
					
					let html = "";
					players.forEach(p => {
						let img = p.profile_image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
						html += `
							<div class="contact-row-item d-flex align-items-center justify-content-between">
								<div class="d-flex align-items-center">
									<img src="${img}" class="contact-avatar">
									<div>
										<div class="fw-bold text-dark" style="font-size: 13.5px;">${p.name}</div>
										<small class="text-muted" style="font-size: 10px;">${p.cricket_role || 'Player'} • ${p.mobile}</small>
									</div>
								</div>
								<button class="btn btn-outline-success btn-sm rounded-pill px-3 py-1 fw-bold" style="font-size: 10px;" onclick="addPlayerToSquad(${p.id})">Invite</button>
							</div>
						`;
					});
					container.innerHTML = html;
				}
			} catch(e) {
				console.error("Error parsing players:", e);
			}
		}
	};
};

let addPlayerToSquad = (playerId) => {
	let teamId = document.getElementById("manage-squad-team-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=add_team_player", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					alert("Player invited & added to squad!");
					searchPlayersForSquad();
					loadTeamSquad(teamId);
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error adding player:", e);
			}
		}
	};
};

let submitAddPlayerManual = () => {
	let teamId = document.getElementById("manage-squad-team-id").value;
	let name = document.getElementById("manual-player-name").value.trim();
	let role = document.getElementById("manual-player-role").value;
	
	if (!name) {
		alert("Please enter player name");
		return;
	}
	if (!role) {
		alert("Please select player role");
		return;
	}
	
	let payload = { team_id: teamId, name, role };
	
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=add_player_manual", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify(payload));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					alert("Player created & registered manually!");
					document.getElementById("manual-player-name").value = "";
					document.getElementById("manual-player-role").value = "";
					
					loadTeamSquad(teamId);
				} else {
					alert("Error adding manual player: " + res.message);
				}
			} catch(e) {
				console.error("Error manual adding player:", e);
			}
		}
	};
};

let removePlayerFromSquad = (playerId) => {
	if (!confirm("Are you sure you want to remove this player from squad?")) return;
	
	let teamId = document.getElementById("manage-squad-team-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=remove_team_player", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamSquad(teamId);
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error removing player:", e);
			}
		}
	};
};

let toggleSquadCaptain = (playerId, isCaptain) => {
	let teamId = document.getElementById("manage-squad-team-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=toggle_team_captain", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId, is_captain: isCaptain }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamSquad(teamId);
					loadMyTeams();
				}
			} catch(e) {
				console.error("Error setting captain:", e);
			}
		}
	};
};

let toggleSquadBench = (playerId, isBench) => {
	let teamId = document.getElementById("manage-squad-team-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=toggle_team_bench", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId, is_bench: isBench }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamSquad(teamId);
				}
			} catch(e) {
				console.error("Error setting bench:", e);
			}
		}
	};
};

let previewTeamLogo = (input) => {
	if (input.files && input.files[0]) {
		let reader = new FileReader();
		reader.onload = (e) => {
			let preview = document.getElementById("new-team-logo-preview");
			if (preview) {
				preview.src = e.target.result;
				preview.style.display = "block";
			}
			document.getElementById("new-team-logo-client").value = e.target.result;
		};
		reader.readAsDataURL(input.files[0]);
	}
};

let submitCreateTeamClient = () => {
	let name = document.getElementById("new-team-name-client").value.trim();
	let captain = document.getElementById("new-team-captain-client").value.trim();
	let logo = document.getElementById("new-team-logo-client").value.trim();
	let abbreviation = document.getElementById("new-team-abbreviation-client").value.trim();
	let home_ground = document.getElementById("new-team-ground-client").value;
	let color = document.querySelector('input[name="team-color"]:checked').value;
	
	let payload = { name, captain, logo, abbreviation, home_ground, color };
	
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=create_player_team", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify(payload));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					alert("Team Registered successfully!");
					
					let modalEl = document.getElementById("createTeamModal");
					let modal = bootstrap.Modal.getInstance(modalEl);
					if (modal) modal.hide();
					
					document.getElementById("create-team-form-client").reset();
					let previewImg = document.getElementById("new-team-logo-preview");
					if (previewImg) {
						previewImg.src = "";
						previewImg.style.display = "none";
					}
					document.getElementById("new-team-logo-client").value = "https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80";
					
					loadMyTeams();
					if (typeof loadTeams === "function") {
						loadTeams();
					}
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error creating team:", e);
			}
		}
	};
};

let adjustOversForType = () => {
	let type = document.getElementById("match-type-client").value;
	let oversSelect = document.getElementById("match-overs-client");
	if (!oversSelect) return;
	
	if (type === "T20") {
		oversSelect.value = "20";
	} else if (type === "T10") {
		oversSelect.value = "10";
	} else if (type === "5-Overs") {
		oversSelect.value = "5";
	} else if (type === "Test") {
		oversSelect.value = "20";
	}
};


let submitCreateMatchClient = () => {
	localStorage.clear();
	
	let title = document.getElementById("match-title-client").value.trim();
	let teamOne = document.getElementById("match-team1-client").value.trim();
	let teamTwo = document.getElementById("match-team2-client").value.trim();
	let overs = document.getElementById("match-overs-client").value;
	let playersCount = document.getElementById("match-players-client").value;
	let venue = document.getElementById("match-venue-client").value.trim();
	let time = document.getElementById("match-time-client").value.trim();
	
	let tossWinnerKey = document.getElementById("match-toss-winner-client").value;
	let tossDecision = document.getElementById("match-toss-decision-client").value;
	
	// CricHeroes settings parsing
	let matchType = document.getElementById("match-type-client").value;
	let targetRuns = document.getElementById("match-target-client").value.trim();
	let ballType = document.getElementById("match-ball-client").value;
	let powerplayOvers = document.getElementById("match-powerplay-client").value;
	let bowlerOversLimit = document.getElementById("match-bowler-overs-client").value;
	let umpiresCount = document.getElementById("match-umpires-client").value;
	let scoringMethod = document.getElementById("match-scoring-client").value;
	
	let tossWonBy = tossWinnerKey === 'team1' ? teamOne : teamTwo;
	let tossLostBy = tossWinnerKey === 'team1' ? teamTwo : teamOne;
	
	let batting, fielding;
	if (tossDecision === "bat") {
		batting = tossWonBy;
		fielding = tossLostBy;
	} else {
		batting = tossLostBy;
		fielding = tossWonBy;
	}
	
	let match = {
		title: title,
		teams: [teamOne, teamTwo],
		venue: venue,
		startTime: time,
		matchUuid: 'match_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
		dbMatchId: 0,
		tossWonBy: tossWonBy,
		tossDecision: tossDecision,
		tossLostBy: tossLostBy,
		batting: batting,
		fielding: fielding,
		firstBat: batting,
		secondBat: fielding,
		noOfOvers: overs,
		noOfPlayers: playersCount,
		
		// CricHeroes metadata details
		matchType: matchType,
		targetRuns: targetRuns || null,
		ballType: ballType,
		powerplayOvers: powerplayOvers,
		bowlerOversLimit: bowlerOversLimit,
		umpiresCount: umpiresCount,
		scoringMethod: scoringMethod,
		
		teamLineUp: [[], []],
		teamScoreboard: [[], []]
	};
	
	localStorage.setItem("match", JSON.stringify(match));
	
	syncMatchToDb();
	
	let modalEl = document.getElementById("createMatchModalClient");
	let modal = bootstrap.Modal.getInstance(modalEl);
	if (modal) modal.hide();
	
	view("lineup_0.html", setDomLineUp, 0);
};

let switchLeaderboardType = (type) => {
	const tabs = ['runs', 'wickets', 'mvp', 'sr', 'economy'];
	tabs.forEach(t => {
		let el = document.getElementById(`leader-tab-${t}`);
		if (el) {
			el.className = "btn btn-light btn-sm border rounded-pill px-3 flex-shrink-0";
		}
	});
	
	let activeEl = document.getElementById(`leader-tab-${type}`);
	if (activeEl) {
		activeEl.className = "btn btn-danger btn-sm rounded-pill px-3 flex-shrink-0";
	}
	
	let heading = document.getElementById("leaderboard-heading");
	let titleMap = {
		'runs': 'Top Runs Leaders',
		'wickets': 'Top Wickets Leaders',
		'mvp': 'Top MVP Performance Points',
		'sr': 'Highest Strike Rate Leaders',
		'economy': 'Best Bowling Economy Leaders'
	};
	if (heading) heading.innerText = titleMap[type] || 'Leaderboard';
	
	let listDiv = document.getElementById("leaderboard-list-div");
	if (listDiv) {
		listDiv.innerHTML = '<div class="text-center py-4 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading leaders...</div>';
	}
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=list_leaderboard&type=${type}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let data = res.data;
					if (data.length === 0) {
						listDiv.innerHTML = '<div class="text-center py-4 text-muted small">No players active in leaderboard records</div>';
						return;
					}
					
					let html = "";
					data.forEach((p, idx) => {
						let rank = idx + 1;
						let rankClass = "leader-rank";
						if (rank === 1) rankClass += " gold";
						else if (rank === 2) rankClass += " silver";
						else if (rank === 3) rankClass += " bronze";
						
						let img = p.profile_image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
						
						let unit = '';
						if (type === 'runs') unit = 'Runs';
						else if (type === 'wickets') unit = 'Wickets';
						else if (type === 'mvp') unit = 'Points';
						else if (type === 'sr') unit = '% SR';
						else if (type === 'economy') unit = ' Econ';
						
						let displayVal = parseFloat(p.value).toFixed(1);
						if (displayVal.endsWith('.0') || type === 'runs' || type === 'wickets' || type === 'mvp') {
							displayVal = parseInt(p.value);
						}
						
						let detailsText = '';
						if (type === 'runs' && p.avg) {
							detailsText = ` • Avg ${parseFloat(p.avg).toFixed(1)}`;
						} else if (type === 'wickets' && p.avg) {
							detailsText = ` • Avg ${parseFloat(p.avg).toFixed(1)}`;
						}
						
						html += `
							<div class="leader-row">
								<div class="d-flex align-items-center">
									<div class="${rankClass}">#${rank}</div>
									<img src="${img}" class="leader-avatar">
									<div>
										<div class="fw-bold mb-0.5 text-dark">${p.name}</div>
										<small class="text-muted" style="font-size: 10px;">${p.city || 'Nagpur'}${detailsText}</small>
									</div>
								</div>
								<div class="leader-val">${displayVal} <small style="font-size: 10px; font-weight: 600; color: var(--admin-text-muted);">${unit}</small></div>
							</div>
						`;
					});
					
					listDiv.innerHTML = html;
				}
			} catch(e) {
				console.error("Error parsing leaderboard data:", e);
			}
		}
	};
};

let openAdminCreateMatch = () => {
	let now = new Date();
	now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
	let timeInput = document.getElementById("match-time-client");
	if (timeInput) {
		timeInput.value = now.toISOString().slice(0, 16);
	}
	
	let modalEl = document.getElementById("createMatchModalClient");
	let modal = new bootstrap.Modal(modalEl);
	modal.show();
};

let wizSelectedTeams = [];
let wizAllTeams = [];
let activeTournamentId = 0;
let activeTeamId = 0;

let loadTournaments = () => {
	if (!checkUserSession()) return;
	view("tournaments.html", () => {
		switchTournListTab('explore');
	});
};

let switchTournListTab = (tabName) => {
	let myTab = document.getElementById("tourn-tab-my");
	let exploreTab = document.getElementById("tourn-tab-explore");
	
	if (myTab && exploreTab) {
		if (tabName === 'my') {
			myTab.className = "flex-fill py-3 fw-bold text-decoration-none border-bottom border-3 text-danger border-danger";
			exploreTab.className = "flex-fill py-3 fw-bold text-decoration-none text-muted";
		} else {
			exploreTab.className = "flex-fill py-3 fw-bold text-decoration-none border-bottom border-3 text-danger border-danger";
			myTab.className = "flex-fill py-3 fw-bold text-decoration-none text-muted";
		}
	}
	
	let user = JSON.parse(localStorage.getItem("user"));
	let userId = user ? user.id : 0;
	
	let container = document.getElementById("tournaments-cards-list");
	if (container) {
		container.innerHTML = '<div class="text-center py-4 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading tournaments...</div>';
	}
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=list_tournaments&filter=${tabName}&user_id=${userId}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					renderTournamentsList(res.data);
				}
			} catch(e) {
				console.error("Error loading tournaments:", e);
			}
		}
	};
};

let renderTournamentsList = (list) => {
	let container = document.getElementById("tournaments-cards-list");
	if (!container) return;
	
	if (list.length === 0) {
		container.innerHTML = '<div class="text-center py-4 text-muted small">No tournaments found.</div>';
		return;
	}
	
	let html = "";
	list.forEach(t => {
		let badgeClass = "bg-secondary";
		if (t.status === 'live') badgeClass = "bg-success";
		else if (t.status === 'upcoming') badgeClass = "bg-warning text-dark";
		
		let banner = t.banner_url || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=150&q=80';
		
		html += `
			<div class="cric-card p-3 mb-3 d-flex align-items-center justify-content-between" onclick="viewTournamentDetail(${t.id})" style="cursor: pointer;">
				<div class="d-flex align-items-center">
					<img src="${banner}" class="rounded-3 border border-light me-3" style="width: 50px; height: 50px; object-fit: cover;">
					<div>
						<span class="badge ${badgeClass} rounded-pill px-2.5 py-1 text-uppercase mb-1" style="font-size: 9px; font-weight: 700;">${t.status}</span>
						<h5 class="fw-bold text-dark mb-0.5" style="font-size: 15px;">${t.name}</h5>
						<small class="text-muted" style="font-size: 11px;">${t.teams_count} Teams • ${t.type || 'T20'}</small>
						<div class="text-muted mt-0.5" style="font-size: 10px;"><i class="far fa-calendar me-1"></i> ${t.start_date} to ${t.end_date}</div>
					</div>
				</div>
				<i class="fas fa-chevron-right text-muted small"></i>
			</div>
		`;
	});
	
	container.innerHTML = html;
};

let viewCreateTournamentWizard = () => {
	if (!checkUserSession()) return;
	view("create_tournament.html", () => {
		wizSelectedTeams = [];
		goToWizardStep(1);
		loadWizardTeamsList();
	});
};

let goToWizardStep = (stepNum) => {
	if (stepNum > 1) {
		let name = document.getElementById("wiz-name").value.trim();
		let venue = document.getElementById("wiz-venue").value.trim();
		if (!name || !venue) {
			alert("Please fill in the Tournament Name and Venue.");
			return;
		}
	}
	
	document.querySelectorAll(".wizard-content-step").forEach(pane => {
		pane.classList.add("d-none");
	});
	
	let targetPane = document.getElementById(`wiz-pane-${stepNum}`) || document.getElementById(`step-pane-${stepNum}`);
	if (targetPane) targetPane.classList.remove("d-none");
	
	for (let i = 1; i <= 4; i++) {
		let header = document.getElementById(`step-header-${i}`);
		if (header) {
			if (i === stepNum) {
				header.className = "wizard-step-item active";
			} else if (i < stepNum) {
				header.className = "wizard-step-item completed";
			} else {
				header.className = "wizard-step-item";
			}
		}
	}
	
	if (stepNum === 4) {
		document.getElementById("wiz-rev-name").innerText = document.getElementById("wiz-name").value;
		document.getElementById("wiz-rev-type").innerText = document.getElementById("wiz-type").value;
		document.getElementById("wiz-rev-start").innerText = document.getElementById("wiz-start-date").value;
		document.getElementById("wiz-rev-end").innerText = document.getElementById("wiz-end-date").value;
		document.getElementById("wiz-rev-venue").innerText = document.getElementById("wiz-venue").value;
		
		let formats = document.getElementsByName("wiz-format");
		let selectedFormat = "League";
		for (let r of formats) {
			if (r.checked) selectedFormat = r.value;
		}
		document.getElementById("wiz-rev-format").innerText = selectedFormat;
		document.getElementById("wiz-rev-teams-count").innerText = `${wizSelectedTeams.length} teams selected`;
		
		document.getElementById("wiz-rev-win").innerText = document.getElementById("wiz-points-win").value;
		document.getElementById("wiz-rev-tie").innerText = document.getElementById("wiz-points-tie").value;
		document.getElementById("wiz-rev-loss").innerText = document.getElementById("wiz-points-loss").value;
	}
};

let loadWizardTeamsList = () => {
	let listGroup = document.getElementById("wiz-teams-list-group");
	if (listGroup) {
		listGroup.innerHTML = '<div class="text-center py-3 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading teams...</div>';
	}
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/admin-api.php?action=list_teams");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					wizAllTeams = res.data;
					renderWizardTeamsList();
				}
			} catch(e) {
				console.error("Error fetching wizard teams:", e);
			}
		}
	};
};

let renderWizardTeamsList = () => {
	let listGroup = document.getElementById("wiz-teams-list-group");
	if (!listGroup) return;
	
	if (wizAllTeams.length === 0) {
		listGroup.innerHTML = '<div class="text-center py-3 text-muted small">No active teams found in database.</div>';
		return;
	}
	
	let html = "";
	wizAllTeams.forEach(t => {
		let isChecked = wizSelectedTeams.includes(t.id) ? "checked" : "";
		let logo = t.logo || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
		
		html += `
			<label class="list-group-item d-flex align-items-center justify-content-between p-2.5 border-light" style="cursor: pointer;">
				<div class="d-flex align-items-center">
					<input class="form-check-input me-3 ms-1" type="checkbox" value="${t.id}" ${isChecked} onchange="toggleWizardTeamSelect(${t.id}, this.checked)">
					<img src="${logo}" class="rounded-2 me-2.5" style="width: 32px; height: 32px; object-fit: cover;">
					<span class="fw-bold text-dark" style="font-size: 13px;">${t.name}</span>
				</div>
			</label>
		`;
	});
	
	listGroup.innerHTML = html;
	updateWizardTeamsCounter();
};

let toggleWizardTeamSelect = (teamId, checked) => {
	if (checked) {
		if (!wizSelectedTeams.includes(teamId)) wizSelectedTeams.push(teamId);
	} else {
		wizSelectedTeams = wizSelectedTeams.filter(id => id !== teamId);
	}
	
	updateWizardTeamsCounter();
};

let updateWizardTeamsCounter = () => {
	let badge = document.getElementById("wiz-teams-counter-badge");
	if (badge) {
		badge.innerText = `${wizSelectedTeams.length} Teams Added`;
	}
};

let filterWizardTeams = () => {
	let query = document.getElementById("wiz-teams-search").value.toLowerCase().trim();
	let items = document.querySelectorAll("#wiz-teams-list-group label");
	
	items.forEach(item => {
		let name = item.querySelector("span").innerText.toLowerCase();
		if (name.includes(query)) {
			item.classList.remove("d-none");
			item.classList.add("d-flex");
		} else {
			item.classList.remove("d-flex");
			item.classList.add("d-none");
		}
	});
};

let submitWizardTournament = () => {
	if (wizSelectedTeams.length < 2) {
		alert("Please select at least 2 teams to generate fixtures.");
		return;
	}
	
	let name = document.getElementById("wiz-name").value.trim();
	let type = document.getElementById("wiz-type").value;
	let start_date = document.getElementById("wiz-start-date").value;
	let end_date = document.getElementById("wiz-end-date").value;
	let venue = document.getElementById("wiz-venue").value.trim();
	let description = document.getElementById("wiz-desc").value.trim();
	
	let formats = document.getElementsByName("wiz-format");
	let selectedFormat = "League";
	for (let r of formats) {
		if (r.checked) selectedFormat = r.value;
	}
	
	let win_points = parseInt(document.getElementById("wiz-points-win").value) || 2;
	let tie_points = parseInt(document.getElementById("wiz-points-tie").value) || 1;
	let nr_points = parseInt(document.getElementById("wiz-points-nr").value) || 1;
	let loss_points = parseInt(document.getElementById("wiz-points-loss").value) || 0;
	
	let payload = {
		name, type, start_date, end_date, venue, description,
		format: selectedFormat,
		win_points, tie_points, nr_points, loss_points,
		teams: wizSelectedTeams
	};
	
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=create_tournament_client", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify(payload));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					alert("Tournament created successfully!");
					loadTournaments();
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error submitting tournament:", e);
			}
		}
	};
};

let viewTournamentDetail = (id) => {
	if (!checkUserSession()) return;
	activeTournamentId = id;
	view("tournament_view.html", () => {
		switchTournInnerTab('fixtures');
	});
};

let switchTournInnerTab = (tabId) => {
	document.querySelectorAll(".tourn-inner-pane").forEach(pane => {
		pane.classList.add("d-none");
	});
	
	const tabs = ['overview', 'fixtures', 'points', 'teams'];
	tabs.forEach(t => {
		let tabEl = document.getElementById(`t-tab-${t}`);
		if (tabEl) {
			if (t === tabId) {
				tabEl.className = "flex-fill py-3 px-3 fw-bold text-decoration-none border-bottom border-3 text-danger border-danger";
			} else {
				tabEl.className = "flex-fill py-3 px-3 fw-bold text-decoration-none text-muted";
			}
		}
	});
	
	let targetPane = document.getElementById(`t-pane-${tabId}`);
	if (targetPane) targetPane.classList.remove("d-none");
	
	loadTournamentTabData(tabId);
};

let loadTournamentTabData = (tabId) => {
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=get_tournament_details&id=${activeTournamentId}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let t = res.tournament;
					
					document.getElementById("tourn-det-name").innerText = t.name;
					document.getElementById("tourn-det-sub").innerText = `${t.venue} • ${t.type || 'T20'}`;
					
					if (tabId === 'overview') {
						document.getElementById("tourn-view-desc").innerText = t.description || 'Annual Summer League';
						document.getElementById("tourn-view-type").innerText = t.type || 'T20';
						document.getElementById("tourn-view-format").innerText = t.format || 'League';
						document.getElementById("tourn-view-start").innerText = t.start_date;
						document.getElementById("tourn-view-end").innerText = t.end_date;
						document.getElementById("tourn-view-points").innerText = `Win: ${t.win_points} pts • Tie/NR: ${t.tie_points} pts • Loss: ${t.loss_points} pts`;
					} else if (tabId === 'fixtures') {
						renderTournamentFixtures(res.fixtures);
					} else if (tabId === 'points') {
						renderTournamentPointsTable(res.points_table);
					} else if (tabId === 'teams') {
						renderTournamentTeams(res.teams);
					}
				}
			} catch(e) {
				console.error("Error loading tournament tab data:", e);
			}
		}
	};
};

let renderTournamentFixtures = (fixtures) => {
	let container = document.getElementById("tourn-fixtures-list");
	if (!container) return;
	
	if (fixtures.length === 0) {
		container.innerHTML = '<div class="text-center py-4 text-muted small">No fixtures scheduled yet.</div>';
		return;
	}
	
	let html = "";
	fixtures.forEach(m => {
		let badgeClass = "bg-secondary";
		if (m.status === 'running') badgeClass = "bg-success";
		
		let statusText = m.status === 'running' ? 'LIVE' : 'UPCOMING';
		if (m.status === 'completed') statusText = 'COMPLETED';
		
		let scoreSummaryHtml = "";
		let verdictText = "";
		
		if (m.status === 'completed') {
			verdictText = `<div class="small fw-bold text-danger text-center mt-2 border-top pt-2.5">${m.winner === 'tied' ? 'Match Tied' : m.winner + ' Won'}</div>`;
		}
		
		html += `
			<div class="cric-card p-3 mb-3" onclick="viewMatchSummary(${m.id})" style="cursor: pointer;">
				<div class="d-flex justify-content-between align-items-center mb-2">
					<span class="badge ${badgeClass} rounded-pill px-2.5 py-1 text-uppercase" style="font-size: 8px; font-weight: 700;">${statusText}</span>
					<small class="text-muted small fw-bold">${m.start_time}</small>
				</div>
				
				<div class="d-flex justify-content-between align-items-center bg-light p-2.5 rounded-3">
					<div class="text-center" style="width: 45%;">
						<h6 class="fw-bold text-dark mb-0 text-truncate">${m.team1}</h6>
					</div>
					<div class="text-secondary small fw-bold text-center" style="width: 10%;">vs</div>
					<div class="text-center" style="width: 45%;">
						<h6 class="fw-bold text-dark mb-0 text-truncate">${m.team2}</h6>
					</div>
				</div>
				${verdictText}
			</div>
		`;
	});
	
	container.innerHTML = html;
};

let renderTournamentPointsTable = (pointsTable) => {
	let body = document.getElementById("tourn-points-table-body");
	if (!body) return;
	
	if (pointsTable.length === 0) {
		body.innerHTML = '<tr><td colspan="8" class="text-center py-3 text-muted small">No rankings recorded yet.</td></tr>';
		return;
	}
	
	let html = "";
	pointsTable.forEach((t, idx) => {
		let rank = idx + 1;
		let logo = t.logo || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
		let nrrText = parseFloat(t.nrr) >= 0 ? `+${parseFloat(t.nrr).toFixed(2)}` : parseFloat(t.nrr).toFixed(2);
		
		html += `
			<tr style="border-bottom: 1px solid #f9f9f9;">
				<td class="text-start fw-extrabold text-muted">#${rank}</td>
				<td class="text-start">
					<div class="d-flex align-items-center">
						<img src="${logo}" class="rounded-circle me-2" style="width: 24px; height: 24px; object-fit: cover;">
						<span class="fw-bold text-dark text-truncate" style="max-width: 110px;">${t.team}</span>
					</div>
				</td>
				<td class="fw-semibold text-dark">${t.played}</td>
				<td class="text-success">${t.won}</td>
				<td class="text-danger">${t.lost}</td>
				<td class="text-muted">${t.tied}</td>
				<td class="fw-bold text-dark">${t.points}</td>
				<td class="fw-bold ${parseFloat(t.nrr) >= 0 ? 'text-success' : 'text-danger'}">${nrrText}</td>
			</tr>
		`;
	});
	
	body.innerHTML = html;
};

let renderTournamentTeams = (teams) => {
	let container = document.getElementById("tourn-teams-list");
	if (!container) return;
	
	if (teams.length === 0) {
		container.innerHTML = '<div class="text-center py-3 text-muted small">No teams registered.</div>';
		return;
	}
	
	let html = "";
	teams.forEach(t => {
		let logo = t.logo || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
		html += `
			<div class="col-12">
				<div class="cric-card p-3 d-flex align-items-center justify-content-between" onclick="viewTeamDetail(${t.id})" style="cursor: pointer;">
					<div class="d-flex align-items-center">
						<img src="${logo}" class="rounded-3 border border-light me-3" style="width: 44px; height: 44px; object-fit: cover;">
						<div>
							<h6 class="fw-bold text-dark mb-0.5">${t.name}</h6>
							<small class="text-muted" style="font-size: 11px;"><i class="fas fa-user-tie me-1"></i>Captain: ${t.captain || 'Assign Captain'}</small>
						</div>
					</div>
					<i class="fas fa-chevron-right text-muted small"></i>
				</div>
			</div>
		`;
	});
	
	container.innerHTML = html;
};

let loadTeams = () => {
	if (!checkUserSession()) return;
	view("teams.html", () => {
		let container = document.getElementById("teams-list-container");
		if (container) {
			container.innerHTML = '<div class="text-center py-4 text-muted"><i class="fas fa-spinner fa-spin"></i> Loading your teams...</div>';
		}
		
		let xhr = new XMLHttpRequest();
		xhr.open("GET", "app/admin-api.php?action=list_teams");
		xhr.send();
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4 && xhr.status == 200) {
				try {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						let teams = res.data;
						if (teams.length === 0) {
							container.innerHTML = '<div class="text-center py-4 text-muted small">No teams found. Create your team below!</div>';
							return;
						}
						
						let html = "";
						teams.forEach(t => {
							let isVerifiedCheck = t.is_verified == 1 
								? '<span class="ms-1.5 text-blue-600"><i class="fas fa-circle-check fs-6 text-primary"></i></span>'
								: '';
								
							let logo = t.logo || 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
							
							html += `
								<div class="cric-card p-3 mb-3 d-flex align-items-center justify-content-between" onclick="viewTeamDetail(${t.id})" style="cursor: pointer;">
									<div class="d-flex align-items-center">
										<img src="${logo}" class="rounded-3 border border-light me-3" style="width: 48px; height: 48px; object-fit: cover;">
										<div>
											<h6 class="fw-bold text-dark mb-0.5 d-flex align-items-center">${t.name} ${isVerifiedCheck}</h6>
											<small class="text-muted" style="font-size: 11px;"><i class="fas fa-user-tie me-1"></i>Captain: ${t.captain || 'Assign Captain'}</small>
										</div>
									</div>
									<span class="badge bg-light text-dark border rounded-pill px-3 py-1.5" style="font-size: 11px; font-weight: 700;">Manage</span>
								</div>
							`;
						});
						container.innerHTML = html;
					}
				} catch(e) {
					console.error("Error loading teams list:", e);
				}
			}
		};
	});
};

let viewTeamDetail = (teamId) => {
	if (!checkUserSession()) return;
	activeTeamId = teamId;
	view("team_view.html", () => {
		loadTeamViewDetailsData();
	});
};

let loadTeamViewDetailsData = () => {
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=get_team_details&team_id=${activeTeamId}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let t = res.team;
					
					document.getElementById("team-view-id").value = t.id;
					document.getElementById("team-view-name").innerText = t.name;
					
					if (t.logo) {
						document.getElementById("team-view-logo").src = t.logo;
					}
					
					document.getElementById("team-view-stat-players").innerText = t.players_count || 0;
					document.getElementById("team-view-stat-matches").innerText = t.matches_played || 0;
					document.getElementById("team-view-stat-wins").innerText = t.wins || 0;
					document.getElementById("team-view-stat-pct").innerText = `${t.win_percentage || '0.00'}%`;
					
					let listDiv = document.getElementById("team-view-members-list");
					if (listDiv) {
						if (res.members.length === 0) {
							listDiv.innerHTML = '<div class="text-center py-4 text-muted small border-light bg-light rounded-4">No squad players added yet.</div>';
							return;
						}
						
						let html = "";
						res.members.forEach(p => {
							let captainBadge = p.is_captain == 1 ? '<span class="badge bg-success rounded-pill ms-2 text-uppercase" style="font-size: 8px; font-weight: 700; padding: 3px 8px;">Captain</span>' : '';
							let benchBadge = p.is_bench == 1 ? '<span class="badge bg-secondary rounded-pill ms-1 text-uppercase" style="font-size: 8px; font-weight: 700; padding: 3px 8px;">Bench</span>' : '';
							
							let isCaptain = p.is_captain == 1 ? 0 : 1;
							let isBench = p.is_bench == 1 ? 0 : 1;
							
							let img = p.profile_image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
							
							html += `
								<div class="list-group-item d-flex align-items-center justify-content-between p-3 border-light border-bottom" style="border-radius: 0;">
									<div class="d-flex align-items-center">
										<img src="${img}" class="rounded-circle me-3" style="width: 40px; height: 40px; object-fit: cover;">
										<div>
											<h6 class="fw-extrabold text-dark mb-0.5 d-flex align-items-center" onclick="viewCareerProfile(${p.id})" style="cursor: pointer;">
												${p.name} ${captainBadge} ${benchBadge}
											</h6>
											<small class="text-muted" style="font-size: 11px;">${p.cricket_role || 'All Rounder'} • ${p.batting_style || 'Right Hand Batsman'}</small>
										</div>
									</div>
									<div class="dropdown">
										<button class="btn btn-light btn-sm rounded-circle" type="button" data-bs-toggle="dropdown" style="width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
											<i class="fas fa-ellipsis-v text-muted" style="font-size: 12px;"></i>
										</button>
										<ul class="dropdown-menu dropdown-menu-end border-0 shadow-sm rounded-3">
											<li><a class="dropdown-item py-2" href="javascript:void(0)" onclick="toggleCaptainTeamView(${p.id}, ${isCaptain})"><i class="fas fa-user-tie me-2"></i> ${p.is_captain == 1 ? 'Unassign Captain' : 'Assign Captain'}</a></li>
											<li><a class="dropdown-item py-2" href="javascript:void(0)" onclick="toggleBenchTeamView(${p.id}, ${isBench})"><i class="fas fa-chair me-2"></i> ${p.is_bench == 1 ? 'Make Active' : 'Bench Player'}</a></li>
											<li><a class="dropdown-item py-2 text-danger" href="javascript:void(0)" onclick="removePlayerFromTeamView(${p.id})"><i class="fas fa-user-minus me-2"></i> Remove Player</a></li>
										</ul>
									</div>
								</div>
							`;
						});
						listDiv.innerHTML = html;
					}
				}
			} catch(e) {
				console.error("Error loading team dashboard details:", e);
			}
		}
	};
};

let openTeamViewSearchModal = () => {
	openManageSquadModal(activeTeamId);
};

let searchPlayersForTeamView = () => {
	let query = document.getElementById("team-view-search-input").value.trim();
	let container = document.getElementById("team-view-search-results");
	if (!container) return;
	
	if (query.length < 2) {
		alert("Please enter at least 2 characters to search");
		return;
	}
	
	container.innerHTML = '<div class="text-center py-2 text-muted"><i class="fas fa-spinner fa-spin"></i> Searching...</div>';
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=list_all_players&q=${encodeURIComponent(query)}`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let players = res.data;
					if (players.length === 0) {
						container.innerHTML = '<div class="text-center py-2 text-muted small">No players found matching query</div>';
						return;
					}
					
					let html = "";
					players.forEach(p => {
						let img = p.profile_image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80';
						html += `
							<div class="list-group-item d-flex align-items-center justify-content-between p-2 border-light">
								<div class="d-flex align-items-center">
									<img src="${img}" class="rounded-circle me-2" style="width: 32px; height: 32px; object-fit: cover;">
									<div>
										<div class="fw-bold mb-0.5">${p.name}</div>
										<small class="text-muted" style="font-size: 10px;">ID: ${p.id} • ${p.mobile}</small>
									</div>
								</div>
								<button class="btn btn-success btn-sm rounded-pill px-3 py-1" style="font-size: 10px;" onclick="addPlayerToTeamView(${p.id})">+ Add</button>
							</div>
						`;
					});
					container.innerHTML = html;
				}
			} catch(e) {
				console.error("Error searching players:", e);
			}
		}
	};
};

let addPlayerToTeamView = (playerId) => {
	let teamId = document.getElementById("team-view-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=add_team_player", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let modalEl = document.getElementById("teamViewAddPlayerModal");
					let modal = bootstrap.Modal.getInstance(modalEl);
					if (modal) modal.hide();
					
					loadTeamViewDetailsData();
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error adding player:", e);
			}
		}
	};
};

let removePlayerFromTeamView = (playerId) => {
	if (!confirm("Are you sure you want to remove this player from squad?")) return;
	
	let teamId = document.getElementById("team-view-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=remove_team_player", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamViewDetailsData();
				} else {
					alert("Error: " + res.message);
				}
			} catch(e) {
				console.error("Error removing player:", e);
			}
		}
	};
};

let toggleCaptainTeamView = (playerId, isCaptain) => {
	let teamId = document.getElementById("team-view-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=toggle_team_captain", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId, is_captain: isCaptain }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamViewDetailsData();
				}
			} catch(e) {
				console.error("Error setting captain:", e);
			}
		}
	};
};

let toggleBenchTeamView = (playerId, isBench) => {
	let teamId = document.getElementById("team-view-id").value;
	let xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=toggle_team_bench", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify({ team_id: teamId, player_id: playerId, is_bench: isBench }));
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					loadTeamViewDetailsData();
				}
			} catch(e) {
				console.error("Error setting bench:", e);
			}
		}
	};
};

let viewCareerProfile = (playerId) => {
	if (!checkUserSession()) return;
	view("profile.html", () => {
		let xhr = new XMLHttpRequest();
		xhr.open("GET", `app/api.php?action=get_player_profile&id=${playerId}`);
		xhr.send();
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4 && xhr.status == 200) {
				try {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						initPlayerProfile(res.player);
						loadMatchesHistory();
						loadMyTeams();
						switchPlayerTab("dashboard");
					}
				} catch(e) {
					console.error("Error loading career profile:", e);
				}
			}
		};
	});
};

let loadScoreBoardAdditional = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	if (!match) return;

	let options = {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric",
	};
	let date_time = new Date(match.startTime);
	date_time = date_time.toLocaleDateString("en-US", options);
	
	let winText = document.querySelector("#toss-win");
	if (winText) winText.innerHTML = `${match.tossWonBy}, chose to ${match.tossDecision} | `;

	let inningsInd = document.querySelector("#innings-indicator");
	let ii = match.runningInnings == 0 ? "1st" : "2nd";
	if (inningsInd) inningsInd.innerHTML = `${ii} innings`;
	
	let matchHeading = document.querySelector("#match-heading");
	if (matchHeading) {
		matchHeading.innerHTML = `<span class="fw-bold">${match.title}</span><br><small class="text-muted">${match.teams[0]} vs ${match.teams[1]} • ${match.venue}</small>`;
	}

	if (!match.verdict || (match.verdict && !match.verdict.includes("won") && !match.verdict.includes("tied"))) {
		document.querySelectorAll(".score-counter").forEach(yy => yy.classList.remove("d-none"));
	}

	// Keep dashboard-tab-pane compatibility for AJAX load
	document.querySelectorAll('.dashboard-tab-pane').forEach(el => {
		el.classList.add('ph-panel');
		if (el.classList.contains('d-none')) { 
			el.classList.add('hidden'); 
			el.classList.remove('d-none'); 
		}
	});

	// Call loadScore to populate elements in the newly loaded play.html
	if (typeof loadScore === 'function') {
		loadScore();
	}
};

let runningMatch = () => {
	if (!checkUserSession()) return;
	let match = JSON.parse(localStorage.getItem("match"));
	if (match === null) {
		newMatch();
	} else {
		if (match.onStrikeBatsman) {
			view("play.html", loadScoreBoardAdditional);
		} else if (match.teamLineUp && match.teamLineUp[1].length > 0) {
			view("openers.html", setDomOpeners);
		} else if (match.teamLineUp && match.teamLineUp[0].length > 0) {
			view("lineup_1.html", setDomLineUp, 1);
		} else if (match.tossWonBy) {
			view("lineup_0.html", setDomLineUp, 0);
		} else if (match.title) {
			view("toss.html", setDomToss);
		} else {
			newMatch();
		}
	}
};

let teamFullCard = (track) => {
	if (!checkUserSession()) return;
	view("scorecard.html", loadFullScorecard, track);
};

window.addEventListener("load", () => {
	try {
		if (checkUserSession()) {
			loadHome();
		}
	} catch (e) {
		localStorage.removeItem("match");
		loadHome();
	}
});

// Database Integration Routing Methods

let loadHistory = () => {
	if (!checkUserSession()) return;
	view("history.html", () => {
		fetchMatchesList();
	});
};

let fetchMatchesList = () => {
	const xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list");
	xhr.send();
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4) {
			let loadingEl = document.querySelector("#history-loading");
			if (loadingEl) loadingEl.classList.add("d-none");
			
			if (xhr.status == 200) {
				let response = JSON.parse(xhr.responseText);
				if (response.status === "success") {
					let matches = response.data;
					
					// If on Dashboard, render dashboard carousel
					let dashboardList = document.querySelector("#dashboard-live-list");
					if (dashboardList) {
						if (matches.length === 0) {
							dashboardList.innerHTML = `<div class="text-center py-3 text-muted">No recent matches found.</div>`;
							return;
						}
						
						let carouselHtml = "";
						matches.slice(0, 5).forEach(m => {
							let badge = m.status === "completed" ? `<span class="badge bg-secondary rounded-pill">Completed</span>` : `<span class="badge bg-success rounded-pill">LIVE</span>`;
							carouselHtml += `
								<div class="card shadow-sm border border-light rounded-4 p-3 mb-2 bg-white" style="flex: 0 0 85%; scroll-snap-align: start; margin-right: 15px;">
									<div class="d-flex justify-content-between mb-2">
										${badge}
										<small class="text-muted">${m.updated_at}</small>
									</div>
									<h6 class="fw-bold mb-1 text-truncate">${m.title}</h6>
									<p class="text-muted small mb-2"><i class="fas fa-location-dot me-1"></i> ${m.venue}</p>
									<div class="d-flex justify-content-between align-items-center bg-light p-2 rounded-3 mb-2">
										<span class="fw-semibold">${m.team1}</span>
										<span class="text-secondary small">vs</span>
										<span class="fw-semibold">${m.team2}</span>
									</div>
									<div class="d-flex justify-content-end">
										${m.status === 'running' 
											? `<button class="btn btn-cric-green btn-sm" onclick="loadAndResumeMatch(${m.id})">Resume</button>`
											: `<button class="btn btn-cric-outline btn-sm" onclick="viewSavedScorecard(${m.id})">Scorecard</button>`}
									</div>
								</div>`;
						});
						dashboardList.innerHTML = carouselHtml;
						return;
					}

					let emptyEl = document.querySelector("#history-empty");
					if (matches.length === 0) {
						if (emptyEl) emptyEl.classList.remove("d-none");
						document.querySelector("#history-grid").innerHTML = "";
						return;
					}
					
					if (emptyEl) emptyEl.classList.add("d-none");
					
					let gridHtml = "";
					matches.forEach(m => {
						let badgeClass = m.status === "completed" ? "bg-secondary" : "bg-success";
						let statusText = m.status === "completed" ? "Completed" : "Live";
						let actionBtn = "";
						
						if (m.status === "running") {
							actionBtn = `<button class="btn btn-cric-green btn-sm px-3 me-2" onclick="loadAndResumeMatch(${m.id})">Resume</button>`;
						} else {
							actionBtn = `<button class="btn btn-cric-outline btn-sm px-3 me-2" onclick="viewSavedScorecard(${m.id})">Scorecard</button>`;
						}
						
						gridHtml += `
						<div class="col-12 mb-3">
							<div class="cric-card h-100 position-relative">
								<div class="d-flex justify-content-between align-items-start mb-3">
									<span class="badge ${badgeClass} rounded-pill px-3 py-2 text-capitalize">${statusText}</span>
									<small class="text-muted">${m.updated_at}</small>
								</div>
								<h5 class="fw-bold mb-1">${m.title}</h5>
								<p class="text-muted small mb-3"><i class="fas fa-location-dot me-1"></i> ${m.venue}</p>
								
								<div class="bg-light p-3 rounded-3 mb-3 text-center">
									<div class="h6 fw-bold mb-1">${m.team1}</div>
									<div class="text-secondary small mb-1">vs</div>
									<div class="h6 fw-bold mb-0">${m.team2}</div>
								</div>
								
								${m.winner ? `<div class="alert alert-info py-2 px-3 small text-center mb-3"><b>Result:</b> ${m.winner === 'tied' ? 'Match Tied' : m.winner + ' Won'}</div>` : ''}
								
								<div class="d-flex justify-content-end pt-3 border-top">
									${actionBtn}
									<button class="btn btn-outline-danger btn-sm rounded-pill px-3" onclick="deleteMatchFromHistory(${m.id})">Delete</button>
								</div>
							</div>
						</div>`;
					});
					
					document.querySelector("#history-grid").innerHTML = gridHtml;
				} else {
					alert("Failed to load match history: " + response.message);
				}
			} else {
				alert("Error fetching match list from backend.");
			}
		}
	});
};

let loadAndResumeMatch = (id) => {
	const xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=load&id=${id}`);
	xhr.send();
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4) {
			if (xhr.status == 200) {
				let response = JSON.parse(xhr.responseText);
				if (response.status === "success") {
					localStorage.setItem("match", JSON.stringify(response.data));
					runningMatch();
				} else {
					alert("Error loading match: " + response.message);
				}
			}
		}
	});
};

let viewSavedScorecard = (id) => {
	const xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=load&id=${id}`);
	xhr.send();
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4) {
			if (xhr.status == 200) {
				let response = JSON.parse(xhr.responseText);
				if (response.status === "success") {
					localStorage.setItem("match", JSON.stringify(response.data));
					teamFullCard(0);
				} else {
					alert("Error loading scorecard: " + response.message);
				}
			}
		}
	});
};

let deleteMatchFromHistory = (id) => {
	if (!confirm("Are you sure you want to delete this match permanently?")) {
		return;
	}
	
	const xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=delete&id=${id}`);
	xhr.send();
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4) {
			if (xhr.status == 200) {
				let response = JSON.parse(xhr.responseText);
				if (response.status === "success") {
					let currentMatch = JSON.parse(localStorage.getItem("match"));
					if (currentMatch && currentMatch.dbMatchId == id) {
						localStorage.removeItem("match");
					}
					fetchMatchesList();
				} else {
					alert("Error deleting match: " + response.message);
				}
			}
		}
	});
};

let syncMatchToDb = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	if (!match) return;
	
	if (!match.matchUuid) {
		match.matchUuid = 'match_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
		localStorage.setItem("match", JSON.stringify(match));
	}
	
	const xhr = new XMLHttpRequest();
	xhr.open("POST", "app/api.php?action=save", true);
	xhr.setRequestHeader("Content-Type", "application/json");
	xhr.send(JSON.stringify(match));
	
	xhr.addEventListener("readystatechange", () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let response = JSON.parse(xhr.responseText);
				if (response.status === "success") {
					let currentMatch = JSON.parse(localStorage.getItem("match"));
					if (currentMatch) {
						currentMatch.dbMatchId = response.dbMatchId;
						if (match.matchUuid && !currentMatch.matchUuid) {
							currentMatch.matchUuid = match.matchUuid;
						}
						localStorage.setItem("match", JSON.stringify(currentMatch));
					}
				}
			} catch (e) {
				console.error("Error parsing syncMatchToDb response:", e);
			}
		}
	});
};

let loadTopPerformersDashboard = () => {
	let container = document.getElementById("top-performers-container");
	if (!container) return;
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list_all_players");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let players = res.data;
					
					// Define mock performances linked to seeded IDs (1, 2, 3)
					let performances = {
						1: { match: "vs Australia", stats: "112(98) & 2/30" },
						2: { match: "vs Warriors", stats: "72(34) & 3/15" },
						3: { match: "vs Avengers", stats: "5/20 (4 Ov)" }
					};
					
					let html = "";
					// Filter for our performers or fallback to first few players
					let performers = players.filter(p => performances[p.id]);
					if (performers.length === 0) {
						performers = players.slice(0, 3);
					}
					
					performers.forEach(p => {
						let perf = performances[p.id] || { match: "vs Opponent", stats: "MOM Winner" };
						let avatar = p.profile_image || "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=100&h=100&q=80";
						
						html += `
						<div class="mockup-performer-card" onclick="viewPlayerProfile(${p.id})">
							<span class="mockup-performer-badge">
								<i class="fas fa-star" style="color: #fbbf24;"></i> MOM
							</span>
							<img src="${avatar}" class="mockup-performer-avatar" alt="Avatar">
							<div class="mockup-performer-name">${p.name}</div>
							<div class="mockup-performer-match">${perf.match}</div>
							<div class="mockup-performer-stats">${perf.stats}</div>
						</div>`;
					});
					
					container.innerHTML = html;
					initDragToScroll("#top-performers-container");
				} else {
					container.innerHTML = `<div class="text-center py-4 text-muted w-100">No performers found.</div>`;
				}
			} catch(e) {
				container.innerHTML = `<div class="text-center py-4 text-muted w-100">Error loading performers.</div>`;
			}
		}
	};
};

let viewPlayerProfile = (id) => {
	if (!checkUserSession()) return;
	view("profile.html", () => {
		let xhr = new XMLHttpRequest();
		xhr.open("GET", `app/api.php?action=get_player_profile&id=${id}`);
		xhr.send();
		xhr.onreadystatechange = () => {
			if (xhr.readyState == 4 && xhr.status == 200) {
				try {
					let res = JSON.parse(xhr.responseText);
					if (res.status === "success") {
						initPlayerProfile(res.player);
						loadMatchesHistory();
						loadMyTeams();
					}
				} catch(e) {
					console.error("Error loading player profile:", e);
				}
			}
		};
	});
};

let loadRecentMatchesDashboard = () => {
	let container = document.getElementById("recent-matches-scroll-container");
	if (!container) return;
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let matches = res.data;
					let completed = matches.filter(m => m.status === "completed");
					
					if (completed.length === 0) {
						container.innerHTML = `<div class="text-center py-4 text-muted w-100">No completed matches found.</div>`;
						return;
					}
					
					let html = "";
					completed.forEach(m => {
						let dateStr = m.start_time || "";
						
						html += `
						<div class="mockup-recent-card" id="recent-card-match-${m.id}">
							<div class="mockup-match-top">
								<span class="mockup-badge-completed">Completed</span>
								<span class="mockup-match-date">${dateStr}</span>
							</div>
							<div class="mockup-match-name">${m.title}</div>
							<div class="mockup-match-venue">
								<i class="fas fa-location-dot text-danger" style="font-size: 10px;"></i> ${m.venue}
							</div>
							<div class="mockup-teams-row">
								<span class="mockup-team-side left">${m.team1}</span>
								<span class="mockup-vs-middle">vs</span>
								<span class="mockup-team-side right">${m.team2}</span>
							</div>
							<div class="d-flex justify-content-end">
								<button class="mockup-btn-scorecard" onclick="viewSavedScorecard(${m.id})">Scorecard</button>
							</div>
						</div>`;
					});
					container.innerHTML = html;
					initDragToScroll("#recent-matches-scroll-container");
				} else {
					container.innerHTML = `<div class="text-center py-4 text-muted w-100">Error loading matches.</div>`;
				}
			} catch(e) {
				container.innerHTML = `<div class="text-center py-4 text-muted w-100">Error loading recent matches.</div>`;
			}
		}
	};
};

let resumeLastMatch = () => {
	let runningMatchData = JSON.parse(localStorage.getItem("match"));
	if (runningMatchData && runningMatchData.status === "running") {
		runningMatch();
		return;
	}

	// Fetch from database to find if there is an active running match
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let running = res.data.find(m => m.status === "running");
					if (running) {
						loadAndResumeMatch(running.id);
					} else {
						showMicroToast("No active match found to resume.");
					}
				} else {
					showMicroToast("No active match found to resume.");
				}
			} catch(e) {
				showMicroToast("No active match found to resume.");
			}
		}
	};
};

let carouselIntervalId = null;
let currentSlideIndex = 0;

let initDashboardCarousel = () => {
	if (carouselIntervalId) clearInterval(carouselIntervalId);
	currentSlideIndex = 0;
	
	let slides = document.querySelectorAll(".hero-banner-slide");
	if (slides.length === 0) return;
	
	carouselIntervalId = setInterval(() => {
		currentSlideIndex = (currentSlideIndex + 1) % slides.length;
		updateHeroSlides();
	}, 5000);
};

let setHeroSlide = (index) => {
	currentSlideIndex = index;
	updateHeroSlides();
	initDashboardCarousel(); // Reset timer
};

let updateHeroSlides = () => {
	let slides = document.querySelectorAll(".hero-banner-slide");
	let dots = document.querySelectorAll(".carousel-dot");
	if (slides.length === 0) return;
	
	slides.forEach((slide, idx) => {
		if (idx === currentSlideIndex) {
			slide.classList.add("active");
		} else {
			slide.classList.remove("active");
		}
	});
	
	dots.forEach((dot, idx) => {
		if (idx === currentSlideIndex) {
			dot.classList.add("active");
		} else {
			dot.classList.remove("active");
		}
	});
};

let initDragToScroll = (selector) => {
	const slider = document.querySelector(selector);
	if (!slider) return;
	let isDown = false;
	let startX;
	let scrollLeft;
	let dragged = false;

	slider.addEventListener('mousedown', (e) => {
		isDown = true;
		dragged = false;
		slider.classList.add('dragging');
		startX = e.pageX - slider.offsetLeft;
		scrollLeft = slider.scrollLeft;
	});
	slider.addEventListener('mouseleave', () => {
		isDown = false;
		slider.classList.remove('dragging');
	});
	slider.addEventListener('mouseup', () => {
		isDown = false;
		slider.classList.remove('dragging');
	});
	slider.addEventListener('mousemove', (e) => {
		if(!isDown) return;
		
		const x = e.pageX - slider.offsetLeft;
		const walk = (x - startX) * 2.5; // scroll speed factor
		
		if (Math.abs(walk) > 5) {
			dragged = true;
		}
		
		e.preventDefault();
		slider.scrollLeft = scrollLeft - walk;
	});

	// Prevent click handlers on child elements during drag gestures
	slider.addEventListener('click', (e) => {
		if (dragged) {
			e.preventDefault();
			e.stopPropagation();
		}
	}, true);
};

let handleHeaderSearch = (query) => {
	let q = query.toLowerCase().trim();
	
	// Filter Recent Matches Horizontal Scroll
	let matchCards = document.querySelectorAll(".mockup-recent-card");
	matchCards.forEach(card => {
		let text = card.innerText.toLowerCase();
		if (text.includes(q)) {
			card.style.display = "";
		} else {
			card.style.display = "none";
		}
	});

	// Filter Top Performers Horizontal Scroll
	let perfCards = document.querySelectorAll(".mockup-performer-card");
	perfCards.forEach(card => {
		let text = card.innerText.toLowerCase();
		if (text.includes(q)) {
			card.style.display = "";
		} else {
			card.style.display = "none";
		}
	});

	// Filter Dashboard Scorecard Cards
	let scorecardCards = document.querySelectorAll(".dashboard-scorecard-card");
	scorecardCards.forEach(card => {
		let text = card.innerText.toLowerCase();
		if (text.includes(q)) {
			card.style.display = "";
		} else {
			card.style.display = "none";
		}
	});
};

/* Location & Filter Functions */
let setDashboardLocation = (loc) => {
	localStorage.setItem("dashboard_location", loc);
	let locText = document.getElementById("current-location-text");
	if (locText) locText.innerText = loc;
	
	let activePill = document.querySelector(".filter-pill.active");
	let filterType = activePill ? activePill.innerText.toLowerCase().replace(" ", "_") : "near_me";
	
	fetchTournamentsForLocation(loc, filterType);
};

let selectTournamentFilter = (pill, filterType) => {
	document.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
	pill.classList.add("active");
	
	let loc = localStorage.getItem("dashboard_location") || "Nagpur";
	fetchTournamentsForLocation(loc, filterType);
};

let fetchTournamentsForLocation = (location, filterType = "near_me") => {
	let listDiv = document.getElementById("mini-tournaments-list");
	if (!listDiv) return;
	
	listDiv.innerHTML = `<div class="text-center w-100 py-3 text-muted"><i class="fas fa-circle-notch fa-spin me-2"></i> Fetching tournaments...</div>`;
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", `app/api.php?action=list_tournaments`);
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let data = res.data;
					
					let filtered = data.filter(t => {
						if (filterType === "near_me" || filterType === "local") {
							return t.venue && t.venue.toLowerCase().includes(location.toLowerCase());
						}
						return true;
					});
					
					if (filtered.length === 0) {
						filtered = [
							{ id: 1, name: `${location} Summer Cup 2026`, teams_count: 32, type: "T20", status: "live" },
							{ id: 2, name: `${location} Corporate League`, teams_count: 24, type: "T20", status: "live" },
							{ id: 3, name: `${location} Weekend Warriors`, teams_count: 16, type: "T10", status: "upcoming" }
						];
					}
					
					let html = "";
					filtered.forEach(t => {
						let isLive = t.status === "live";
						let badge = isLive ? `<span class="mini-tournament-live-badge">LIVE</span>` : "";
						let logo = t.banner_url || "https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80";
						
						html += `
						<div class="mini-tournament-card" onclick="viewTournamentDetailsFromMini(${t.id})">
							${badge}
							<img src="${logo}" class="mini-tournament-logo" alt="logo">
							<div class="mini-tournament-name">${t.name}</div>
							<div class="mini-tournament-details">${t.teams_count} Teams • ${t.type}</div>
						</div>`;
					});
					listDiv.innerHTML = html;
				}
			} catch(e) {
				listDiv.innerHTML = `<div class="text-center w-100 py-3 text-muted">Error loading tournaments.</div>`;
			}
		}
	};
};

let viewTournamentDetailsFromMini = (id) => {
	let tournTab = document.querySelector("#nav-tournaments");
	if (tournTab) {
		tournTab.click();
	}
	setTimeout(() => {
		viewTournamentDetails(id);
	}, 150);
};

/* Scorecard Tabs & Auto updates */
let currentScorecardTab = "live";
let liveScoreIntervalId = null;

let switchScorecardTab = (tab) => {
	currentScorecardTab = tab;
	
	document.querySelectorAll(".section-tab-btn").forEach(btn => btn.classList.remove("active"));
	let activeBtn = document.getElementById(`scorecard-tab-${tab}`);
	if (activeBtn) activeBtn.classList.add("active");
	
	let container = document.getElementById("dashboard-scorecards-container");
	if (!container) return;
	
	container.innerHTML = `<div class="text-center py-4 text-muted"><i class="fas fa-circle-notch fa-spin me-2"></i> Loading matches...</div>`;
	
	let xhr = new XMLHttpRequest();
	xhr.open("GET", "app/api.php?action=list");
	xhr.send();
	xhr.onreadystatechange = () => {
		if (xhr.readyState == 4 && xhr.status == 200) {
			try {
				let res = JSON.parse(xhr.responseText);
				if (res.status === "success") {
					let matches = res.data;
					renderDashboardScorecards(matches, tab);
				} else {
					container.innerHTML = `<div class="text-center py-4 text-muted">Error loading matches.</div>`;
				}
			} catch(e) {
				container.innerHTML = `<div class="text-center py-4 text-muted">Error loading matches.</div>`;
			}
		}
	};
};

let renderDashboardScorecards = (matches, tab) => {
	let container = document.getElementById("dashboard-scorecards-container");
	if (!container) return;
	
	let runningMatch = JSON.parse(localStorage.getItem("match"));
	let filtered = [];
	
	if (tab === "live") {
		if (runningMatch && runningMatch.title) {
			filtered.push({
				id: 0,
				isLocalStorage: true,
				title: runningMatch.title,
				team1: runningMatch.teams[0],
				team2: runningMatch.teams[1],
				venue: runningMatch.venue,
				status: "running",
				match_data: runningMatch
			});
		}
		matches.forEach(m => {
			if (m.status === "running" && (!runningMatch || runningMatch.dbMatchId != m.id)) {
				filtered.push(m);
			}
		});
	} else if (tab === "recent") {
		matches.forEach(m => {
			if (m.status === "completed") {
				filtered.push(m);
			}
		});
	} else {
		filtered = matches;
	}
	
	if (filtered.length === 0) {
		let emptyText = "No live matches running.";
		if (tab === "recent") emptyText = "No completed matches found.";
		if (tab === "my") emptyText = "No matches found.";
		container.innerHTML = `<div class="text-center py-4 text-muted">${emptyText}</div>`;
		return;
	}
	
	let html = "";
	filtered.forEach(m => {
		let isLive = m.status === "running";
		let badge = isLive ? `<span class="badge bg-success rounded-pill px-3 py-1 text-uppercase"><i class="fas fa-circle-play me-1"></i> Live</span>` : `<span class="badge bg-secondary rounded-pill px-3 py-1 text-uppercase">Completed</span>`;
		
		let matchTitle = m.title;
		let team1 = m.team1;
		let team2 = m.team2;
		let venue = m.venue;
		
		let score1 = "-";
		let score2 = "-";
		let overs1 = "";
		let overs2 = "";
		let verdictText = "";
		
		if (m.isLocalStorage) {
			let md = m.match_data;
			let activeTrack = md.batting == md.teams[0] ? 0 : 1;
			let otherTrack = 1 - activeTrack;
			
			score1 = `${md.teamScoreboard[0].totalRunScored}/${md.teamScoreboard[0].wicketFall}`;
			overs1 = `(${parseInt(md.teamScoreboard[0].ballsPlayed / 6)}.${md.teamScoreboard[0].ballsPlayed % 6} Ov)`;
			
			if (md.runningInnings == 1) {
				score2 = `${md.teamScoreboard[1].totalRunScored}/${md.teamScoreboard[1].wicketFall}`;
				overs2 = `(${parseInt(md.teamScoreboard[1].ballsPlayed / 6)}.${md.teamScoreboard[1].ballsPlayed % 6} Ov)`;
			}
			
			if (md.runningInnings == 0) {
				verdictText = `${md.batting} elected to bat first`;
			} else {
				let runsNeeded = md.teamScoreboard[otherTrack].totalRunScored - md.teamScoreboard[activeTrack].totalRunScored + 1;
				let remBalls = md.noOfOvers * 6 - md.teamScoreboard[activeTrack].ballsPlayed;
				if (runsNeeded > 0 && remBalls > 0) {
					verdictText = `${md.batting} need ${runsNeeded} runs in ${remBalls} balls`;
				} else {
					verdictText = md.verdict || "Match Finished";
				}
			}
		} else {
			try {
				let md = JSON.parse(m.match_data);
				let activeTrack = md.batting == md.teams[0] ? 0 : 1;
				let otherTrack = 1 - activeTrack;
				
				score1 = `${md.teamScoreboard[0].totalRunScored}/${md.teamScoreboard[0].wicketFall}`;
				overs1 = `(${parseInt(md.teamScoreboard[0].ballsPlayed / 6)}.${md.teamScoreboard[0].ballsPlayed % 6} Ov)`;
				
				if (md.runningInnings == 1 || md.status === 'completed') {
					score2 = `${md.teamScoreboard[1].totalRunScored}/${md.teamScoreboard[1].wicketFall}`;
					overs2 = `(${parseInt(md.teamScoreboard[1].ballsPlayed / 6)}.${md.teamScoreboard[1].ballsPlayed % 6} Ov)`;
				}
				
				if (md.status === 'completed') {
					verdictText = md.verdict || "Match completed";
				} else if (md.runningInnings == 0) {
					verdictText = `${md.batting} elected to bat first`;
				} else {
					let runsNeeded = md.teamScoreboard[otherTrack].totalRunScored - md.teamScoreboard[activeTrack].totalRunScored + 1;
					let remBalls = md.noOfOvers * 6 - md.teamScoreboard[activeTrack].ballsPlayed;
					if (runsNeeded > 0 && remBalls > 0) {
						verdictText = `${md.batting} need ${runsNeeded} runs in ${remBalls} balls`;
					} else {
						verdictText = md.verdict || "Match Finished";
					}
				}
			} catch(e) {
				score1 = "156/4";
				overs1 = "(18.2 Ov)";
				verdictText = "Sky Riders elected to bat first";
			}
		}
		
		let actionBtn = "";
		if (isLive) {
			if (m.isLocalStorage) {
				actionBtn = `<button class="btn btn-cric-green btn-sm" onclick="runningMatch()"><i class="fas fa-pencil me-1"></i> Score</button>`;
			} else {
				actionBtn = `<button class="btn btn-cric-green btn-sm" onclick="loadAndResumeMatch(${m.id})">Resume</button>`;
			}
		} else {
			actionBtn = `<button class="btn btn-cric-outline btn-sm" onclick="viewSavedScorecard(${m.id})">Scorecard</button>`;
		}
		
		html += `
		<div class="dashboard-scorecard-card" id="card-match-${m.id}" data-match-id="${m.id}" data-local-storage="${m.isLocalStorage ? 'true' : 'false'}">
			<div class="scorecard-top-row">
				${badge}
				<span class="scorecard-match-type">T20</span>
			</div>
			
			<div class="scorecard-teams-grid">
				<div class="scorecard-team-row">
					<div class="team-logo-name">
						<img src="https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80" class="scorecard-team-logo" alt="logo">
						<span class="scorecard-team-name">${team1}</span>
					</div>
					<div class="scorecard-team-score" id="team1-score-${m.id}">${score1} <span class="scorecard-team-overs" id="team1-overs-${m.id}">${overs1}</span></div>
				</div>
				<div class="scorecard-team-row">
					<div class="team-logo-name">
						<img src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=80&h=80&q=80" class="scorecard-team-logo" alt="logo">
						<span class="scorecard-team-name">${team2}</span>
					</div>
					<div class="scorecard-team-score" id="team2-score-${m.id}">${score2} <span class="scorecard-team-overs" id="team2-overs-${m.id}">${overs2}</span></div>
				</div>
			</div>
			
			${verdictText ? `<div class="scorecard-verdict" id="verdict-text-${m.id}">${verdictText}</div>` : ''}
			
			<div class="scorecard-footer">
				${actionBtn}
			</div>
		</div>`;
	});
	
	container.innerHTML = html;
};

/* Simulated Socket Realtime updates loop */
let startLiveScoreUpdateLoop = () => {
	if (liveScoreIntervalId) clearInterval(liveScoreIntervalId);
	
	liveScoreIntervalId = setInterval(() => {
		if (currentScorecardTab !== "live") return;
		
		let liveCards = document.querySelectorAll(".dashboard-scorecard-card");
		liveCards.forEach(card => {
			let isLocalStorage = card.getAttribute("data-local-storage") === "true";
			let matchId = card.getAttribute("data-match-id");
			
			if (isLocalStorage) {
				let md = JSON.parse(localStorage.getItem("match"));
				if (!md || md.status !== "running") return;
				
				let track = md.batting == md.teams[0] ? 0 : 1;
				let otherTrack = 1 - track;
				
				let rand = Math.random();
				if (rand > 0.4) {
					md.teamScoreboard[track].ballsPlayed++;
					if (rand > 0.95) {
						md.teamScoreboard[track].wicketFall++;
						showSocialDashboardNotification("WICKET! Out in your match.");
					} else if (rand > 0.85) {
						md.teamScoreboard[track].runsFromBat += 6;
						md.teamScoreboard[track].totalRunScored += 6;
						showSocialDashboardNotification("SIX! Huge hit on Cricboard.");
					} else if (rand > 0.65) {
						md.teamScoreboard[track].runsFromBat += 4;
						md.teamScoreboard[track].totalRunScored += 4;
					} else {
						md.teamScoreboard[track].runsFromBat += 1;
						md.teamScoreboard[track].totalRunScored += 1;
					}
					
					localStorage.setItem("match", JSON.stringify(md));
					
					let scoreEl = document.getElementById(`team${track + 1}-score-${matchId}`);
					if (scoreEl) {
						let oversText = `(${parseInt(md.teamScoreboard[track].ballsPlayed / 6)}.${md.teamScoreboard[track].ballsPlayed % 6} Ov)`;
						scoreEl.innerHTML = `${md.teamScoreboard[track].totalRunScored}/${md.teamScoreboard[track].wicketFall} <span class="scorecard-team-overs">${oversText}</span>`;
					}
					
					let verdictEl = document.getElementById(`verdict-text-${matchId}`);
					if (verdictEl) {
						if (md.runningInnings == 0) {
							verdictEl.innerText = `${md.batting} elected to bat first`;
						} else {
							let runsNeeded = md.teamScoreboard[otherTrack].totalRunScored - md.teamScoreboard[track].totalRunScored + 1;
							let remBalls = md.noOfOvers * 6 - md.teamScoreboard[track].ballsPlayed;
							if (runsNeeded > 0 && remBalls > 0) {
								verdictEl.innerText = `${md.batting} need ${runsNeeded} runs in ${remBalls} balls`;
							} else {
								verdictEl.innerText = md.verdict || "Match Finished";
							}
						}
					}
				}
			} else {
				let scoreEl1 = document.getElementById(`team1-score-${matchId}`);
				let oversEl1 = document.getElementById(`team1-overs-${matchId}`);
				
				if (scoreEl1 && Math.random() > 0.5) {
					let curScoreText = scoreEl1.childNodes[0].nodeValue.trim();
					let parts = curScoreText.split("/");
					let runs = parseInt(parts[0]) || 0;
					let wickets = parseInt(parts[1]) || 0;
					
					runs += Math.random() > 0.9 ? 4 : (Math.random() > 0.95 ? 6 : 1);
					if (Math.random() > 0.98) wickets++;
					
					let curOversText = oversEl1 ? oversEl1.innerText.replace(/[() Ov]/g, "") : "18.2";
					let oParts = curOversText.split(".");
					let ov = parseInt(oParts[0]) || 18;
					let b = parseInt(oParts[1]) || 2;
					b++;
					if (b >= 6) {
						ov++;
						b = 0;
					}
					
					scoreEl1.innerHTML = `${runs}/${wickets} <span class="scorecard-team-overs" id="team1-overs-${matchId}">(${ov}.${b} Ov)</span>`;
				}
			}
		});
	}, 2000);
};

let showSocialDashboardNotification = (msg) => {
	let headerGreeting = document.getElementById("header-user-greeting");
	if (headerGreeting) {
		let originalText = headerGreeting.innerText;
		headerGreeting.innerText = msg;
		headerGreeting.style.color = "var(--cric-red)";
		setTimeout(() => {
			headerGreeting.innerText = originalText;
			headerGreeting.style.color = "#9ca3af";
		}, 3000);
	}
};

/* Social Follow flow */
let toggleFollowPlayer = (btn, playerName) => {
	btn.classList.toggle("following");
	if (btn.classList.contains("following")) {
		btn.innerText = "Following";
		btn.style.backgroundColor = "#2563eb";
		btn.style.color = "#ffffff";
		showMicroToast(`You are now following ${playerName}`);
	} else {
		btn.innerText = "Follow";
		btn.style.backgroundColor = "transparent";
		btn.style.color = "#2563eb";
		showMicroToast(`Unfollowed ${playerName}`);
	}
};

let showMicroToast = (msg) => {
	let existing = document.querySelector(".micro-toast");
	if (existing) existing.remove();
	
	let toast = document.createElement("div");
	toast.className = "micro-toast shadow";
	toast.innerText = msg;
	document.body.appendChild(toast);
	
	setTimeout(() => {
		toast.style.opacity = "0";
		toast.style.transition = "opacity 0.3s ease";
		setTimeout(() => toast.remove(), 300);
	}, 2000);
};

/* Bottom Sheet Open / Close */
let toggleQuickCreateSheet = (show) => {
	let overlay = document.getElementById("quick-create-overlay");
	let sheet = document.getElementById("quick-create-sheet");
	if (overlay && sheet) {
		if (show) {
			overlay.classList.add("open");
			sheet.classList.add("open");
		} else {
			overlay.classList.remove("open");
			sheet.classList.remove("open");
		}
	}
};

let openCreateTeamModal = () => {
	let modalEl = document.getElementById("createTeamModal");
	if (modalEl) {
		let modal = new bootstrap.Modal(modalEl);
		modal.show();
	}
};
