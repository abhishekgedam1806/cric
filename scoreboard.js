let getVerdict = () => {
	// returns one of four three integers
	// 1 = first innings running
	// 2 = first innings ends
	// 3 = second innings running
	// 4 = second innings ends
	let match = JSON.parse(localStorage.getItem("match"));
	let track = match.batting == match.teams[0] ? 0 : 1;
	let firstInningsOver = false;
	let crr = (
		(match.teamScoreboard[track].totalRunScored /
			match.teamScoreboard[track].ballsPlayed) *
		6
	).toFixed(2);
	if (match.teamScoreboard[track].ballsPlayed == 0) {
		crr = "0.00";
	}

	match.verdictFlag = 1;
	// first innings
	if (match.runningInnings == 0) {
		match.verdict = `Current run rate: ${crr}`;
		let prevMsg = "";
		if (
			// if all out
			match.noOfPlayers ==
			match.teamScoreboard[track].wicketFall + 1
		) {
			firstInningsOver = true;
			prevMsg = `All out<br>${match.lastWicketFallMessage}`;
		} else if (
			// if over is completed
			match.noOfOvers * 6 ==
			match.teamScoreboard[track].ballsPlayed
		) {
			firstInningsOver = true;
			prevMsg = `${match.noOfOvers} over is completed<br>`;
		}
		if (firstInningsOver) {
			match.verdictFlag = 2;
			new bootstrap.Modal(
				document.querySelector("#second-innings-modal")
			).show();
			document.querySelector(
				"#second-innings-message"
			).innerHTML = `${prevMsg}<br>${match.batting} - ${
				match.teamScoreboard[track].totalRunScored
			}/${match.teamScoreboard[track].wicketFall}<br>${match.fielding} Needs ${
				match.teamScoreboard[track].totalRunScored + 1
			} runs to win from ${match.noOfOvers} overs at ${(
				(match.teamScoreboard[track].totalRunScored + 1) /
				match.noOfOvers
			).toFixed(2)} RPO`;

			document.querySelector("#proceed").onclick = () => {
				console.log("proceed clicked – starting 2nd innings");
				match.runningInnings = 1;
				[match.batting, match.fielding] = [match.fielding, match.batting];
				match.onStrikeBatsman = "";
				match.nonStrikeBatsman = "";
				match.onStrikeBowler = "";
				match.lastBowler = "";

				// Determine the new batting team index AFTER the swap
				let newTrack = match.batting == match.teams[0] ? 0 : 1;

				// Reset the new batting team's scoreboard for 2nd innings
				// Keep totalRunScored / wicketFall / ballsPlayed etc from lineUpSetup
				// but ensure runtime fields are fresh
				match.teamScoreboard[newTrack].curOver = [];
				match.teamScoreboard[newTrack].completedOversRuns = match.teamScoreboard[newTrack].completedOversRuns || [];
				match.teamScoreboard[newTrack].noOfBatsmanBatted = 0;
				match.teamScoreboard[newTrack].noOfBowlerBowled = 0;
				match.teamScoreboard[newTrack].currentPartnership = { runs: 0, balls: 0, batsmen: [] };
				match.teamScoreboard[newTrack].partnerships = match.teamScoreboard[newTrack].partnerships || [];

				// Reset the new bowling team's (1-newTrack) over tracking
				match.teamScoreboard[1 - newTrack].curOver = [];
				match.teamScoreboard[1 - newTrack].completedOversRuns = match.teamScoreboard[1 - newTrack].completedOversRuns || [];
				match.teamScoreboard[1 - newTrack].noOfBowlerBowled = match.teamScoreboard[1 - newTrack].noOfBowlerBowled || 0;

				// Reset all player hasBatted/hasBowled flags for 2nd innings batters (new batting team)
				match.teamLineUp[newTrack].forEach(p => {
					p.hasBatted = false;
					p.batPosition = 12;
					p.status = "yet to bat";
					p.gotOut = false;
					p.runScored = 0;
					p.ballFaced = 0;
					p.ballDotted = 0;
					p.fourHitted = 0;
					p.sixHitted = 0;
				});

				// Reset bowler stats for the new bowling team
				match.teamLineUp[1 - newTrack].forEach(p => {
					p.hasBowled = false;
					p.bowlPosition = 12;
					p.ballBowled = 0;
					p.runGiven = 0;
					p.dotGiven = 0;
					p.maidenGiven = 0;
					p.fourConsidered = 0;
					p.sixConsidered = 0;
					p.wideGiven = 0;
					p.noBallGiven = 0;
					p.wicketTaken = 0;
				});

				localStorage.setItem("match", JSON.stringify(match));
				for (yy of document.querySelectorAll(".score-counter")) {
					yy.classList.add("d-none");
				}
				view("openers.html", setDomOpeners);
			};
		}
	}

	// second innings
	else {
		match.verdictFlag = 3;
		console.log("second");
		// match running = wickets in hand and balls remaining
		// match ended = all out or ball is over
		// match results with wickets in hand and balls remaining
		let runsNeeded =
			match.teamScoreboard[1 - track].totalRunScored -
			match.teamScoreboard[track].totalRunScored +
			1;
		let remBowls =
			match.noOfOvers * 6 - match.teamScoreboard[track].ballsPlayed;
		let rr = ((runsNeeded / remBowls) * 6).toFixed(2);

		if (
			match.teamScoreboard[track].totalRunScored ==
			match.teamScoreboard[1 - track].totalRunScored
		) {
			// score level, 2 possibilities either score level if match running or match tied if match ended
			if (
				match.teamScoreboard[track].wicketFall + 1 < match.noOfPlayers &&
				remBowls > 0
			) {
				//match running
				match.verdict = `current rate: ${crr} | score is level, needs 1 run from ${remBowls} balls | required rate: ${rr}`;
			} else if (
				match.teamScoreboard[track].wicketFall + 1 == match.noOfPlayers ||
				remBowls == 0
			) {
				// All out or balls over
				match.verdictFlag = 4;
				match.verdict = "Match tied";
				for (yy of document.querySelectorAll(".score-counter")) {
					yy.classList.add("d-none");
				}
			}
		} else if (
			match.teamScoreboard[track].totalRunScored <
			match.teamScoreboard[1 - track].totalRunScored
		) {
			// runs needed, two possibilities, either lose or to fillup target
			if (
				match.teamScoreboard[track].wicketFall + 1 == match.noOfPlayers ||
				remBowls == 0
			) {
				match.verdictFlag = 4;
				match.verdict = `${match.fielding} won by ${runsNeeded - 1} runs`;
				for (yy of document.querySelectorAll(".score-counter")) {
					yy.classList.add("d-none");
				}
			} else if (
				match.teamScoreboard[track].wicketFall + 1 < match.noOfPlayers &&
				remBowls > 0
			) {
				match.verdict = `current rate: ${crr} | needs ${runsNeeded} runs from ${remBowls} balls | required rate: ${rr}`;
			}
		} else if (
			match.teamScoreboard[track].totalRunScored >
			match.teamScoreboard[1 - track].totalRunScored
		) {
			// team batting second wins
			match.verdictFlag = 4;
			match.verdict = `${match.batting} won by ${
				match.noOfPlayers - 1 - match.teamScoreboard[track].wicketFall
			} wickets with ${remBowls} balls remaining.`;
			for (yy of document.querySelectorAll(".score-counter")) {
				yy.classList.add("d-none");
			}
		}
	}
	document.querySelector("#verdict").innerHTML = match.verdict;
	localStorage.setItem("match", JSON.stringify(match));
};

let loadScore = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	if (!match || !match.teamLineUp) return;

	let track = match.batting == match.teams[0] ? 0 : 1;

	let batsmanId1 = match.teamLineUp[track].findIndex(
		(playerObj) => playerObj.name == match.onStrikeBatsman
	);
	let batsmanId2 = match.teamLineUp[track].findIndex(
		(playerObj) => playerObj.name == match.nonStrikeBatsman
	);
	let bowlerId = match.teamLineUp[1 - track].findIndex(
		(playerObj) => playerObj.name == match.onStrikeBowler
	);

	let displaybatsman1 = "";
	let displaybatsman2 = "";
	let displayBowler = "";

	let showNewBatsmanModal = false;
	let showNewBowlerModal = false;

	// Calculate strike rates
	let batsmanOneStrikeRate = "0.00";
	let batsmanTwoStrikeRate = "0.00";
	let bowler_economy = "0.00";

	if (batsmanId1 !== -1) {
		let batsman1 = match.teamLineUp[track][batsmanId1];
		match.teamLineUp[track][batsmanId1].hasBatted = true;
		batsmanOneStrikeRate = batsman1.ballFaced > 0 ? ((batsman1.runScored * 100) / batsman1.ballFaced).toFixed(2) : "0.00";

		// Table row for play.html
		displaybatsman1 = `<tr>
			<td class="ph-td-l">${batsman1.name}<span class="striker-indicator-star"><i class="fas fa-star"></i></span></td>
			<td class="ph-td-c">${batsman1.runScored}</td>
			<td class="ph-td-c">${batsman1.ballFaced}</td>
			<td class="ph-td-c">${batsman1.fourHitted}</td>
			<td class="ph-td-c">${batsman1.sixHitted}</td>
			<td class="ph-td-r">${batsmanOneStrikeRate}</td>
		</tr>`;
	} else {
		displaybatsman1 = `<tr><td class="ph-td-l ph-sel">Select Striker*</td><td class="ph-td-c" colspan="5">—</td></tr>`;
		if (!match.verdict || (!match.verdict.includes("won") && !match.verdict.includes("tied"))) {
			showNewBatsmanModal = true;
		}
	}

	if (batsmanId2 !== -1) {
		let batsman2 = match.teamLineUp[track][batsmanId2];
		match.teamLineUp[track][batsmanId2].hasBatted = true;
		batsmanTwoStrikeRate = batsman2.ballFaced > 0 ? ((batsman2.runScored * 100) / batsman2.ballFaced).toFixed(2) : "0.00";

		// Table row for play.html
		displaybatsman2 = `<tr>
			<td class="ph-td-l">${batsman2.name}</td>
			<td class="ph-td-c">${batsman2.runScored}</td>
			<td class="ph-td-c">${batsman2.ballFaced}</td>
			<td class="ph-td-c">${batsman2.fourHitted}</td>
			<td class="ph-td-c">${batsman2.sixHitted}</td>
			<td class="ph-td-r">${batsmanTwoStrikeRate}</td>
		</tr>`;
	} else {
		displaybatsman2 = `<tr><td class="ph-td-l ph-sel">Select Non-Striker</td><td class="ph-td-c" colspan="5">—</td></tr>`;
		if (batsmanId1 !== -1 && (!match.verdict || (!match.verdict.includes("won") && !match.verdict.includes("tied")))) {
			showNewBatsmanModal = true;
		}
	}

	if (bowlerId !== -1) {
		let bowler = match.teamLineUp[1 - track][bowlerId];
		match.teamLineUp[1 - track][bowlerId].hasBowled = true;
		bowler_economy = bowler.ballBowled > 0 ? ((bowler.runGiven * 6) / bowler.ballBowled).toFixed(2) : "0.00";

		// Table row for play.html
		displayBowler = `<tr>
			<td class="ph-td-l">${bowler.name}</td>
			<td class="ph-td-c">${parseInt(bowler.ballBowled / 6)}.${bowler.ballBowled % 6}</td>
			<td class="ph-td-c">${bowler.runGiven}</td>
			<td class="ph-td-c">${bowler.maidenGiven}</td>
			<td class="ph-td-c">${bowler.wicketTaken}</td>
			<td class="ph-td-r">${bowler_economy}</td>
		</tr>`;
	} else {
		displayBowler = `<tr><td class="ph-td-l ph-sel">Select Bowler</td><td class="ph-td-c" colspan="5">—</td></tr>`;
		if (!match.verdict || (!match.verdict.includes("won") && !match.verdict.includes("tied"))) {
			showNewBowlerModal = true;
		}
	}

	// 1. Update Core UI elements (with safety checks for element existence)
	let teamNameEl = document.querySelector("#teamName");
	if (teamNameEl) teamNameEl.innerHTML = `${match.batting} - `;

	let scoreAndWicketEl = document.querySelector("#scoreAndWicket");
	if (scoreAndWicketEl) {
		scoreAndWicketEl.innerHTML = `${match.teamScoreboard[track].totalRunScored}/${match.teamScoreboard[track].wicketFall}`;
	}

	let showOverEl = document.querySelector("#showOver");
	if (showOverEl) {
		showOverEl.innerHTML = `Overs: ${parseInt(match.teamScoreboard[track].ballsPlayed / 6)}.${match.teamScoreboard[track].ballsPlayed % 6} (${match.noOfOvers})`;
	}

	let b1El = document.querySelector("#batsman1");
	if (b1El) b1El.innerHTML = displaybatsman1;

	let b2El = document.querySelector("#batsman2");
	if (b2El) b2El.innerHTML = displaybatsman2;

	let bowlerEl = document.querySelector("#bowler");
	if (bowlerEl) bowlerEl.innerHTML = displayBowler;

	// Populate team logos and titles
	let matchTitleEl = document.querySelector("#dash-match-title");
	if (matchTitleEl) matchTitleEl.innerText = match.title || "Live Match";
	
	let matchSubEl = document.querySelector("#dash-match-subtitle");
	if (matchSubEl) matchSubEl.innerText = `${match.matchType || 'T20'} • Match 12`;

	let getInitials = (name) => {
		if (!name) return "?";
		let cleanName = name.trim();
		let parts = cleanName.split(/\s+/);
		if (parts.length >= 2) {
			return (parts[0][0] + parts[1][0]).toUpperCase();
		}
		return cleanName.substring(0, 3).toUpperCase();
	};

	let initials1 = getInitials(match.teams[0]);
	let initials2 = getInitials(match.teams[1]);

	let team1NameEl = document.querySelector("#team1-name-display");
	if (team1NameEl) team1NameEl.innerText = match.teams[0];
	
	let team2NameEl = document.querySelector("#team2-name-display");
	if (team2NameEl) team2NameEl.innerText = match.teams[1];

	// Team 1 Logo / Fallback
	let logo1 = document.querySelector("#team1-logo");
	let fallback1 = document.querySelector("#team1-logo-fallback");
	if (match.teamLogos && match.teamLogos[0]) {
		if (logo1) {
			logo1.src = match.teamLogos[0];
			logo1.classList.remove("d-none");
		}
		if (fallback1) fallback1.classList.add("d-none");
	} else {
		if (logo1) logo1.classList.add("d-none");
		if (fallback1) {
			fallback1.innerText = initials1;
			fallback1.classList.remove("d-none");
		}
	}

	// Team 2 Logo / Fallback
	let logo2 = document.querySelector("#team2-logo");
	let fallback2 = document.querySelector("#team2-logo-fallback");
	if (match.teamLogos && match.teamLogos[1]) {
		if (logo2) {
			logo2.src = match.teamLogos[1];
			logo2.classList.remove("d-none");
		}
		if (fallback2) fallback2.classList.add("d-none");
	} else {
		if (logo2) logo2.classList.add("d-none");
		if (fallback2) {
			fallback2.innerText = initials2;
			fallback2.classList.remove("d-none");
		}
	}

	// Calculate and render CRR / RRR
	let crr = match.teamScoreboard[track].ballsPlayed > 0 ? 
		((match.teamScoreboard[track].totalRunScored / match.teamScoreboard[track].ballsPlayed) * 6).toFixed(2) : "0.00";
	
	let crrEl = document.querySelector("#val-crr");
	if (crrEl) crrEl.innerText = crr;

	let rrrEl = document.querySelector("#val-rrr");
	let rrrWrapper = document.querySelector("#rrr-display-wrapper");
	
	if (match.runningInnings == 1) {
		let targetVal = match.teamScoreboard[1 - track].totalRunScored + 1;
		let runsNeeded = targetVal - match.teamScoreboard[track].totalRunScored;
		let remBowls = match.noOfOvers * 6 - match.teamScoreboard[track].ballsPlayed;
		let rrr = remBowls > 0 ? ((runsNeeded / remBowls) * 6).toFixed(2) : "0.00";

		if (rrrEl) rrrEl.innerText = rrr;
		if (rrrWrapper) rrrWrapper.classList.remove("d-none");
		
		// Innings 2 Batted Indication
		let teamBattedEl = document.querySelector("#teamBatted");
		if (teamBattedEl) teamBattedEl.classList.remove("d-none");
		let teamBattedScoreEl = document.querySelector("#teamBattedNameScoreWicket");
		if (teamBattedScoreEl) {
			teamBattedScoreEl.innerHTML = `${match.fielding} - ${match.teamScoreboard[1 - track].totalRunScored}/${match.teamScoreboard[1 - track].wicketFall} (${parseInt(match.teamScoreboard[1 - track].ballsPlayed / 6)}.${match.teamScoreboard[1 - track].ballsPlayed % 6})`;
		}
	} else {
		if (rrrWrapper) rrrWrapper.classList.add("d-none");
		let teamBattedEl = document.querySelector("#teamBatted");
		if (teamBattedEl) teamBattedEl.classList.add("d-none");
	}

	// 2. This Over Chips Timeline
	let overContainer = document.querySelector("#over");
	if (overContainer) {
		overContainer.innerHTML = "";
		let curOverList = match.teamScoreboard[track].curOver || [];
		if (curOverList.length === 0) {
			overContainer.innerHTML = `<span class="text-muted small" style="font-size: 11.5px;">Waiting for ball...</span>`;
		} else {
			curOverList.forEach((j) => {
				let chip = document.createElement("span");
				chip.className = "ball-outcome-chip";
				chip.innerText = j;

				// outcome styles
				if (j.includes("W")) {
					chip.classList.add("wicket");
				} else if (j.includes("wd")) {
					chip.classList.add("wide");
				} else if (j.includes("nb")) {
					chip.classList.add("noball");
				} else if (j.includes("4")) {
					chip.classList.add("four");
				} else if (j.includes("6")) {
					chip.classList.add("six");
				} else if (j.includes("0")) {
					chip.classList.add("dot");
				} else {
					chip.classList.add("runs-123");
				}
				overContainer.appendChild(chip);
			});
		}
	}

	// 3. Update Verdict and Situational status
	getVerdict();
	match = JSON.parse(localStorage.getItem("match"));

	let verdictCard = document.querySelector("#match-verdict-card");
	let verdictEl = document.querySelector("#verdict");
	if (verdictEl) {
		if (match.runningInnings == 1 && match.verdictFlag < 4) {
			let targetVal = match.teamScoreboard[1 - track].totalRunScored + 1;
			let runsNeeded = targetVal - match.teamScoreboard[track].totalRunScored;
			let remBowls = match.noOfOvers * 6 - match.teamScoreboard[track].ballsPlayed;
			verdictEl.innerHTML = `${match.batting} need <strong class="status-runs-text" style="display:inline; font-size:15px; margin:0;">${runsNeeded} runs</strong> in <strong>${remBowls} balls</strong>`;
			if (verdictCard) verdictCard.style.borderColor = "var(--live-red)";
		} else {
			verdictEl.innerHTML = match.verdict || "Match just started";
			if (verdictCard) {
				if (match.verdictFlag === 4) {
					verdictCard.style.borderColor = "var(--live-green)";
					verdictCard.style.background = "rgba(15, 157, 88, 0.05)";
					verdictEl.style.color = "var(--live-green)";
				} else {
					verdictCard.style.borderColor = "var(--live-border)";
					verdictCard.style.background = "var(--live-surface)";
					verdictEl.style.color = "var(--live-text-primary)";
				}
			}
		}
	}

	// 4. Update Tabs content (Commentary, Scorecard, Info, Analytics)
	updateCommentaryTab(match, track);
	updateScorecardTab(match, track);
	updateAnalyticsTab(match, track);
	updateInfoTab(match, track);

	syncMatchToDb();

	// Modal popups for next batter/bowler selection
	if (showNewBatsmanModal) {
		setTimeout(() => {
			let modalEl = document.querySelector("#new-batsman");
			if (modalEl) {
				let inst = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
				inst.show();

				let elevenOption = "";
				match.teamLineUp[track].forEach((e) => {
					if (!e.gotOut && e.name != match.onStrikeBatsman && e.name != match.nonStrikeBatsman) {
						elevenOption += `<option value="${e.name}">${e.name}</option>`;
					}
				});
				let selectEl = document.querySelector("#newBatsman");
				if (selectEl) selectEl.innerHTML = elevenOption;

				let setBtn = document.querySelector("#setnewBatsman");
				if (setBtn) {
					setBtn.onclick = () => {
						let newPickedBatsman = selectEl.value;
						if (newPickedBatsman) {
							let matchToUpdate = JSON.parse(localStorage.getItem("match"));
							let targetField = (batsmanId1 === -1) ? "onStrikeBatsman" : "nonStrikeBatsman";
							matchToUpdate[targetField] = newPickedBatsman;
							matchToUpdate.teamScoreboard[track].noOfBatsmanBatted++;

							let newBatsmanId = matchToUpdate.teamLineUp[track].findIndex(
								(playerObj) => playerObj.name == newPickedBatsman
							);
							if (newBatsmanId !== -1) {
								matchToUpdate.teamLineUp[track][newBatsmanId].hasBatted = true;
								matchToUpdate.teamLineUp[track][newBatsmanId].batPosition =
									matchToUpdate.teamScoreboard[track].noOfBatsmanBatted;
								matchToUpdate.teamLineUp[track][newBatsmanId].status = "not out";
							}
							
							// Partnership tracking reset/restart
							matchToUpdate.teamScoreboard[track].currentPartnership = {
								runs: 0,
								balls: 0,
								batsmen: [matchToUpdate.onStrikeBatsman, matchToUpdate.nonStrikeBatsman]
							};

							localStorage.setItem("match", JSON.stringify(matchToUpdate));
							loadScore();
							overCompletionCheck();
						}
					};
				}
			}
		}, 100);
	} else if (showNewBowlerModal) {
		setTimeout(() => {
			let modalEl = document.querySelector("#new-bowler");
			if (modalEl) {
				let inst = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
				inst.show();

				let elevenOneOption = "";
				match.teamLineUp[1 - track].forEach((e) => {
					if (e.name != match.lastBowler) {
						elevenOneOption += `<option value="${e.name}">${e.name}</option>`;
					}
				});
				let selectEl = document.querySelector("#newBowler");
				if (selectEl) selectEl.innerHTML = elevenOneOption;

				let setBtn = document.querySelector("#setNewBowler");
				if (setBtn) {
					setBtn.onclick = () => {
						let newPickedBowler = selectEl.value;
						if (newPickedBowler) {
							let matchToUpdate = JSON.parse(localStorage.getItem("match"));
							matchToUpdate.onStrikeBowler = newPickedBowler;
							let fTrack = matchToUpdate.fielding == matchToUpdate.teams[0] ? 0 : 1;
							let bowlerId = matchToUpdate.teamLineUp[fTrack].findIndex(
								(playerObj) => playerObj.name == newPickedBowler
							);
							if (bowlerId !== -1) {
								matchToUpdate.teamLineUp[fTrack][bowlerId].hasBowled = true;
								if (matchToUpdate.teamLineUp[fTrack][bowlerId].bowlPosition == 12) {
									matchToUpdate.teamScoreboard[fTrack].noOfBowlerBowled++;
									matchToUpdate.teamLineUp[fTrack][bowlerId].bowlPosition =
										matchToUpdate.teamScoreboard[fTrack].noOfBowlerBowled;
								}
							}
							localStorage.setItem("match", JSON.stringify(matchToUpdate));
							loadScore();
						}
					};
				}
			}
		}, 100);
	}
};

/* ==========================================================================
   Wagon Wheel deterministic renderer
   ========================================================================== */
function hashCode(str) {
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		hash = str.charCodeAt(i) + ((hash << 5) - hash);
	}
	return Math.abs(hash);
}

let renderWagonWheel = (match, track) => {
	let linesContainer = document.querySelector("#wagon-shots-lines");
	if (!linesContainer) return;
	linesContainer.innerHTML = "";

	let batsmen = match.teamLineUp[track] || [];
	batsmen.forEach((b) => {
		if (!b.hasBatted || b.runScored === 0) return;
		
		let fours = b.fourHitted || 0;
		let sixes = b.sixHitted || 0;
		let singles = Math.max(0, b.runScored - (fours * 4 + sixes * 6));

		let shotIndex = 0;
		for (let i = 0; i < fours; i++) {
			drawShotLine(linesContainer, b.name, "four", shotIndex++);
		}
		for (let i = 0; i < sixes; i++) {
			drawShotLine(linesContainer, b.name, "six", shotIndex++);
		}
		for (let i = 0; i < singles; i++) {
			drawShotLine(linesContainer, b.name, "single", shotIndex++);
		}
	});
};

let drawShotLine = (container, batsmanName, type, index) => {
	let angleSeed = hashCode(batsmanName + "_" + type + "_" + index);
	let angle = (angleSeed % 360) * Math.PI / 180;
	
	let dist = 50 + (angleSeed % 40); 
	let strokeColor = "#9ca3af";
	let strokeWidth = "1.5";
	
	if (type === "four") {
		strokeColor = "var(--live-green)"; 
		strokeWidth = "2";
		dist = 88;
	} else if (type === "six") {
		strokeColor = "#8b5cf6"; 
		strokeWidth = "2.5";
		dist = 94;
	} else if (type === "single") {
		strokeColor = "var(--live-blue)"; 
		strokeWidth = "1.2";
		dist = 30 + (angleSeed % 35);
	}
	
	let x2 = 100 + Math.cos(angle) * dist;
	let y2 = 100 + Math.sin(angle) * dist;
	
	let line = document.createElementNS("http://www.w3.org/2000/svg", "line");
	line.setAttribute("x1", "100");
	line.setAttribute("y1", "100");
	line.setAttribute("x2", x2.toFixed(1));
	line.setAttribute("y2", y2.toFixed(1));
	line.setAttribute("stroke", strokeColor);
	line.setAttribute("stroke-width", strokeWidth);
	line.setAttribute("opacity", "0.85");
	container.appendChild(line);
};

/* ==========================================================================
   Manhattan over-by-over graph
   ========================================================================== */
let renderManhattan = (match, track) => {
	let barsContainer = document.querySelector("#manhattan-bars");
	if (!barsContainer) return;
	barsContainer.innerHTML = "";

	let completedRuns = match.teamScoreboard[track].completedOversRuns || [];
	let currentOverRuns = 0;
	let curOverList = match.teamScoreboard[track].curOver || [];
	curOverList.forEach(ball => {
		let runsVal = parseInt(ball) || 0;
		if (ball.includes("wd") || ball.includes("nb")) {
			currentOverRuns += 1 + (parseInt(ball) || 0);
		} else {
			currentOverRuns += runsVal;
		}
	});
	
	let allOvers = [...completedRuns];
	if (curOverList.length > 0) {
		allOvers.push(currentOverRuns);
	}
	
	if (allOvers.length === 0) {
		let text = document.createElementNS("http://www.w3.org/2000/svg", "text");
		text.setAttribute("x", "100");
		text.setAttribute("y", "60");
		text.setAttribute("text-anchor", "middle");
		text.setAttribute("fill", "#9ca3af");
		text.setAttribute("font-size", "10");
		text.textContent = "No overs completed yet.";
		barsContainer.appendChild(text);
		return;
	}

	let maxRuns = Math.max(6, ...allOvers);
	let barWidth = Math.min(15, 150 / allOvers.length);
	
	allOvers.forEach((runs, i) => {
		let barHeight = (runs / maxRuns) * 80;
		let x = 25 + i * (barWidth + 4);
		let y = 100 - barHeight;
		
		let rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
		rect.setAttribute("x", x.toFixed(1));
		rect.setAttribute("y", y.toFixed(1));
		rect.setAttribute("width", barWidth.toFixed(1));
		rect.setAttribute("height", barHeight.toFixed(1));
		rect.setAttribute("fill", i === allOvers.length - 1 ? "var(--live-blue)" : "var(--live-green)");
		rect.setAttribute("rx", "2");
		barsContainer.appendChild(rect);
		
		let text = document.createElementNS("http://www.w3.org/2000/svg", "text");
		text.setAttribute("x", (x + barWidth / 2).toFixed(1));
		text.setAttribute("y", (y - 3).toFixed(1));
		text.setAttribute("text-anchor", "middle");
		text.setAttribute("fill", "#374151");
		text.setAttribute("font-size", "8");
		text.setAttribute("font-weight", "bold");
		text.textContent = runs;
		barsContainer.appendChild(text);

		let overText = document.createElementNS("http://www.w3.org/2000/svg", "text");
		overText.setAttribute("x", (x + barWidth / 2).toFixed(1));
		overText.setAttribute("y", "110");
		overText.setAttribute("text-anchor", "middle");
		overText.setAttribute("fill", "#9ca3af");
		overText.setAttribute("font-size", "7");
		overText.textContent = "O" + (i + 1);
		barsContainer.appendChild(overText);
	});
};

/* ==========================================================================
   Worm Graph renderer
   ========================================================================== */
let renderWorm = (match) => {
	let lineTeam1 = document.querySelector("#worm-line-team1");
	let lineTeam2 = document.querySelector("#worm-line-team2");
	if (!lineTeam1 || !lineTeam2) return;

	lineTeam1.setAttribute("d", "");
	lineTeam2.setAttribute("d", "");

	let totalOvers = parseInt(match.noOfOvers) || 20;

	let drawWormLine = (pathEl, teamTrack, isCurrentBatting) => {
		let completed = match.teamScoreboard[teamTrack].completedOversRuns || [];
		let curOverList = match.teamScoreboard[teamTrack].curOver || [];
		
		let allOvers = [...completed];
		if (isCurrentBatting && curOverList.length > 0) {
			allOvers.push(match.teamScoreboard[teamTrack].totalRunScored);
		}
		
		if (allOvers.length === 0) return;

		let maxRuns = Math.max(10, match.teamScoreboard[0].totalRunScored, match.teamScoreboard[1].totalRunScored);

		let cumScore = 0;
		let points = [{ x: 20, y: 100 }];
		
		allOvers.forEach((runs, idx) => {
			if (isCurrentBatting && idx === allOvers.length - 1) {
				cumScore = match.teamScoreboard[teamTrack].totalRunScored;
			} else {
				cumScore += runs;
			}
			
			let x = 20 + ((idx + 1) / totalOvers) * 160;
			let y = 100 - (cumScore / maxRuns) * 80;
			points.push({ x: x, y: y });
		});

		let pathD = "M" + points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" L");
		pathEl.setAttribute("d", pathD);
	};

	let currentBattingTrack = match.batting == match.teams[0] ? 0 : 1;
	drawWormLine(lineTeam1, 0, currentBattingTrack === 0);
	drawWormLine(lineTeam2, 1, currentBattingTrack === 1);
};

/* ==========================================================================
   Commentary Feed tab populate
   ========================================================================== */
let updateCommentaryTab = (match, track) => {
	let listEl = document.querySelector("#dashboard-commentary-list");
	if (!listEl) return;

	let history = match.commentaryHistory || [];
	if (history.length === 0) {
		listEl.innerHTML = `<div class="text-center py-5 text-muted fw-semibold small" style="font-size:12.5px;">No commentary yet — score the first ball!</div>`;
		return;
	}

	let html = "";
	// Render latest events on top
	for (let i = history.length - 1; i >= 0; i--) {
		let item = history[i];
		let badgeClass = "dot";
		let outcomeText = item.event ? item.event.substring(0, 3) : "";
		
		if (item.event && (item.event.includes("WICKET") || (item.type && item.type.includes("wicket")))) {
			badgeClass = "wicket";
			outcomeText = "W";
		} else if (item.type === "four" || (item.event && item.event.includes("FOUR"))) {
			badgeClass = "four";
			outcomeText = "4";
		} else if (item.type === "six" || (item.event && item.event.includes("SIX"))) {
			badgeClass = "six";
			outcomeText = "6";
		} else if (item.type === "wide" || (item.event && item.event.includes("WIDE"))) {
			badgeClass = "wide";
			outcomeText = "Wd";
		} else if (item.type === "noball" || (item.event && item.event.includes("NO BALL"))) {
			badgeClass = "noball";
			outcomeText = "Nb";
		} else if (item.event && parseInt(item.event) > 0) {
			badgeClass = "runs-123";
			outcomeText = parseInt(item.event).toString();
		}

		// Mini Wagon Wheel Renderer
		let miniWheelHtml = "";
		if (item.angle !== undefined && item.angle !== null) {
			let rad = (item.angle * Math.PI) / 180;
			let dist = 40; // max radius for mini wheel (box size 100x100, center at 50,50)
			if (item.type === "four") dist = 43;
			else if (item.type === "six") dist = 46;
			else dist = 22 + (item.angle % 18);

			let x2 = 50 + Math.cos(rad) * dist;
			let y2 = 50 + Math.sin(rad) * dist;

			let strokeColor = "#9ca3af";
			if (item.type === "four") strokeColor = "#0F9D58";
			else if (item.type === "six") strokeColor = "#8b5cf6";
			else strokeColor = "#1A73E8";

			miniWheelHtml = `
			<div class="mini-wagon-container" style="display:flex; align-items:center; gap:10px; margin-top:8px; background:var(--live-surface); border:1px solid var(--live-border); border-radius:10px; padding:6px 12px; width:fit-content; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
				<svg width="44" height="44" viewBox="0 0 100 100" style="background:#fff; border-radius:50%; border:1px solid var(--live-border); flex-shrink:0;">
					<circle cx="50" cy="50" r="45" fill="#f0fdf4" opacity="0.6"/>
					<circle cx="50" cy="50" r="45" fill="none" stroke="#2e7d32" stroke-width="1.8"/>
					<circle cx="50" cy="50" r="30" fill="none" stroke="#c8e6c9" stroke-width="0.8" stroke-dasharray="2,2"/>
					<rect x="47" y="39" width="6" height="22" fill="#f3f4f6" stroke="#8d6e63" stroke-width="0.8"/>
					<line x1="50" y1="50" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round"/>
					<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3" fill="${strokeColor}"/>
				</svg>
				<div>
					<div style="font-size:10px; font-weight:800; color:var(--live-text-secondary); text-transform:uppercase; letter-spacing:0.4px;">Shot Direction</div>
					<div style="font-size:12px; font-weight:800; color:var(--live-text-primary);">${item.shotType || 'Regular Shot'}</div>
				</div>
			</div>`;
		}

		html += `
		<div class="comm-feed-item animate-fade-in" style="padding: 14px 0; border-bottom: 1px solid var(--live-border);">
			<div class="comm-item-left" style="width: 52px;">
				<span class="comm-over-number" style="font-size: 12.5px;">${item.over}</span>
				<span class="ball-outcome-chip ${badgeClass}" style="margin-top: 5px; width: 32px; height: 32px; font-size: 12px;">${outcomeText}</span>
			</div>
			<div class="comm-item-right">
				<h6 class="comm-event-headline" style="font-size: 13.5px; font-weight: 800; margin-bottom: 4px;">${item.event}</h6>
				<p class="comm-event-desc" style="font-size: 12.5px; line-height: 1.45; color: var(--live-text-primary);">${item.desc}</p>
				${miniWheelHtml}
			</div>
		</div>`;
	}
	listEl.innerHTML = html;
};

/* ==========================================================================
   Scorecard Tab Tables populate
   ========================================================================== */
let updateScorecardTab = (match, track) => {
	let battingBody = document.querySelector("#dash-batting-tbody");
	let bowlingBody = document.querySelector("#dash-bowling-tbody");
	let extrasBadge = document.querySelector("#dash-extras-badge");
	let scoreSummary = document.querySelector("#dash-score-summary-text");
	let fowList = document.querySelector("#dash-fow-list");
	let partnershipsList = document.querySelector("#dash-partnerships-list");

	if (!battingBody || !bowlingBody) return;

	// Batting Table
	let batsmanArray = [...match.teamLineUp[track]];
	batsmanArray.sort((x, y) => (x.batPosition || 12) - (y.batPosition || 12));

	let batHtml = "";
	batsmanArray.forEach((b) => {
		if (!b.hasBatted) return;
		let sr = b.ballFaced > 0 ? ((b.runScored * 100) / b.ballFaced).toFixed(2) : "0.00";
		batHtml += `
		<tr class="border-bottom border-light">
			<td><strong>${b.name}</strong>${b.name === match.onStrikeBatsman ? '*' : ''}</td>
			<td class="text-muted text-capitalize">${b.status}</td>
			<td class="text-center fw-bold">${b.runScored}</td>
			<td class="text-center">${b.ballFaced}</td>
			<td class="text-center">${b.fourHitted}</td>
			<td class="text-center">${b.sixHitted}</td>
			<td class="text-end fw-bold text-secondary">${sr}</td>
		</tr>`;
	});
	if (batHtml === "") batHtml = `<tr><td colspan="7" class="text-center text-muted">Innings not started.</td></tr>`;
	battingBody.innerHTML = batHtml;

	// Bowling Table
	let bowlerArray = [...match.teamLineUp[1 - track]];
	bowlerArray.sort((x, y) => (x.bowlPosition || 12) - (y.bowlPosition || 12));

	let bowlHtml = "";
	bowlerArray.forEach((bw) => {
		if (!bw.hasBowled) return;
		let eco = bw.ballBowled > 0 ? ((bw.runGiven * 6) / bw.ballBowled).toFixed(2) : "0.00";
		bowlHtml += `
		<tr class="border-bottom border-light">
			<td><strong>${bw.name}</strong></td>
			<td class="text-center">${parseInt(bw.ballBowled / 6)}.${bw.ballBowled % 6}</td>
			<td class="text-center fw-bold">${bw.runGiven}</td>
			<td class="text-center">${bw.maidenGiven}</td>
			<td class="text-center fw-bold text-success">${bw.wicketTaken}</td>
			<td class="text-end fw-bold text-secondary">${eco}</td>
		</tr>`;
	});
	if (bowlHtml === "") bowlHtml = `<tr><td colspan="6" class="text-center text-muted">No bowlers used yet.</td></tr>`;
	bowlingBody.innerHTML = bowlHtml;

	// Extras
	let extrasVal = match.teamScoreboard[track].runsFromExtras || 0;
	if (extrasBadge) extrasBadge.innerText = `Extras: ${extrasVal}`;

	if (scoreSummary) {
		let total = match.teamScoreboard[track].totalRunScored || 0;
		let wickets = match.teamScoreboard[track].wicketFall || 0;
		let balls = match.teamScoreboard[track].ballsPlayed || 0;
		scoreSummary.innerText = `Score: ${total}/${wickets} | Overs: ${parseInt(balls / 6)}.${balls % 6} (${match.noOfOvers})`;
	}

	// Fall of Wickets
	let fowArray = match.teamScoreboard[track].fallOfWickets || [];
	if (fowList) {
		if (fowArray.length === 0) {
			fowList.innerHTML = `<div class="text-muted small text-center py-2">No wickets fallen yet.</div>`;
		} else {
			let fowHtml = "";
			fowArray.forEach((fow) => {
				fowHtml += `
				<div class="detail-list-row border-bottom border-light py-1.5">
					<span>Wicket #${fow.wicketNo}: <strong>${fow.batsman}</strong></span>
					<span class="text-danger fw-bold">${fow.score} runs (${fow.over} Ov)</span>
				</div>`;
			});
			fowList.innerHTML = fowHtml;
		}
	}

	// Partnerships
	let partArray = match.teamScoreboard[track].partnerships || [];
	let curPart = match.teamScoreboard[track].currentPartnership;
	
	if (partnershipsList) {
		let partHtml = "";
		partArray.forEach((part, idx) => {
			partHtml += `
			<div class="detail-list-row border-bottom border-light py-1.5">
				<span>Partnership #${idx + 1}: <strong>${part.batsmen ? part.batsmen.join(' & ') : 'Batsmen'}</strong></span>
				<span class="text-primary fw-bold">${part.runs} runs off ${part.balls} balls</span>
			</div>`;
		});
		
		// Render active/current partnership
		if (curPart && (curPart.runs > 0 || curPart.balls > 0)) {
			partHtml += `
			<div class="detail-list-row py-1.5 bg-light px-2 rounded-2">
				<span>Active: <strong>${curPart.batsmen ? curPart.batsmen.join(' & ') : 'Batsmen'}</strong></span>
				<span class="text-success fw-bold">${curPart.runs} runs off ${curPart.balls} balls*</span>
			</div>`;
		}
		
		if (partHtml === "") {
			partnershipsList.innerHTML = `<div class="text-muted small text-center py-2">No partnerships logged.</div>`;
		} else {
			partnershipsList.innerHTML = partHtml;
		}
	}
};

/* ==========================================================================
   Advanced Analytics Tab populate
   ========================================================================== */
let updateAnalyticsTab = (match, track) => {
	// Win Probability
	let winT1Label = document.querySelector("#win-team1-label");
	let winT2Label = document.querySelector("#win-team2-label");
	let probT1Bar = document.querySelector("#prob-team1");
	let probT2Bar = document.querySelector("#prob-team2");
	let probT1Val = document.querySelector("#prob-team1-val");
	let probT2Val = document.querySelector("#prob-team2-val");

	if (winT1Label && winT2Label) {
		winT1Label.innerText = match.teams[0];
		winT2Label.innerText = match.teams[1];
	}

	let probTeam1 = 50;
	if (match.runningInnings == 0) {
		// First Innings win prob
		let crr = match.teamScoreboard[track].ballsPlayed > 0 ? 
			(match.teamScoreboard[track].totalRunScored / match.teamScoreboard[track].ballsPlayed) * 6 : 6;
		let wickets = match.teamScoreboard[track].wicketFall || 0;
		probTeam1 = 50 + (crr - 6) * 5 - wickets * 4;
		probTeam1 = Math.max(10, Math.min(90, Math.round(probTeam1)));
	} else {
		// Second Innings win prob
		let targetVal = match.teamScoreboard[1 - track].totalRunScored + 1;
		let runsNeeded = targetVal - match.teamScoreboard[track].totalRunScored;
		let remBowls = match.noOfOvers * 6 - match.teamScoreboard[track].ballsPlayed;
		
		if (runsNeeded <= 0) {
			probTeam1 = (track === 0) ? 100 : 0;
		} else if (remBowls <= 0) {
			probTeam1 = (track === 0) ? 0 : 100;
		} else {
			let rrr = (runsNeeded / remBowls) * 6;
			let wickets = match.teamScoreboard[track].wicketFall || 0;
			let wicketsLeft = match.noOfPlayers - 1 - wickets;
			
			let chasingProb = 50 + wicketsLeft * 6 - (rrr - 6) * 10;
			chasingProb = Math.max(5, Math.min(95, Math.round(chasingProb)));
			
			// track represents the currently batting team
			probTeam1 = (track === 0) ? chasingProb : (100 - chasingProb);
		}
	}
	
	let probTeam2 = 100 - probTeam1;
	if (probT1Bar && probT2Bar && probT1Val && probT2Val) {
		probT1Bar.style.width = `${probTeam1}%`;
		probT2Bar.style.width = `${probTeam2}%`;
		probT1Val.innerText = `${probTeam1}%`;
		probT2Val.innerText = `${probTeam2}%`;
	}

	// Projected Scores
	let crr = match.teamScoreboard[track].ballsPlayed > 0 ? 
		(match.teamScoreboard[track].totalRunScored / match.teamScoreboard[track].ballsPlayed) * 6 : 0;
	let totalOvers = parseInt(match.noOfOvers) || 20;

	let projCrr = Math.round(match.teamScoreboard[track].totalRunScored + (crr * (totalOvers - (match.teamScoreboard[track].ballsPlayed / 6))));
	let proj8rpo = Math.round(match.teamScoreboard[track].totalRunScored + (8 * (totalOvers - (match.teamScoreboard[track].ballsPlayed / 6))));

	let projCrrEl = document.querySelector("#projected-crr-val");
	if (projCrrEl) projCrrEl.innerText = crr > 0 ? `${projCrr}` : "-";

	let proj8rpoEl = document.querySelector("#projected-8rpo-val");
	if (proj8rpoEl) proj8rpoEl.innerText = `${proj8rpo}`;

	// MVP Prediction
	let mvpNameEl = document.querySelector("#mvp-player-name");
	let mvpStatsEl = document.querySelector("#mvp-stats-desc");
	let mvpAvatarEl = document.querySelector("#mvp-avatar");
	
	if (mvpNameEl && mvpStatsEl) {
		// Find highest run scorer or wicket taker
		let players = [...match.teamLineUp[0], ...match.teamLineUp[1]];
		let topMvp = null;
		let maxImpact = -1;
		
		players.forEach(p => {
			let runs = p.runScored || 0;
			let wickets = p.wicketTaken || 0;
			let impact = runs + wickets * 25 + (p.fourHitted || 0) * 1 + (p.sixHitted || 0) * 2;
			if (impact > maxImpact) {
				maxImpact = impact;
				topMvp = p;
			}
		});

		if (topMvp) {
			mvpNameEl.innerText = topMvp.name;
			let initials = topMvp.name.substring(0, 2).toUpperCase();
			if (mvpAvatarEl) mvpAvatarEl.src = `https://placehold.co/100x100/0f9d58/ffffff?text=${initials}`;
			
			if (topMvp.hasBowled) {
				let o = parseInt(topMvp.ballBowled / 6);
				let r = topMvp.ballBowled % 6;
				mvpStatsEl.innerText = `Impact Score: ${maxImpact} • Runs: ${topMvp.runScored || 0} • Spell: ${o}.${r}-${topMvp.maidenGiven || 0}-${topMvp.runGiven || 0}-${topMvp.wicketTaken || 0}`;
			} else {
				mvpStatsEl.innerText = `Impact Score: ${maxImpact} • Runs: ${topMvp.runScored || 0} (${topMvp.ballFaced || 0} balls) • SR: ${topMvp.ballFaced > 0 ? ((topMvp.runScored * 100) / topMvp.ballFaced).toFixed(1) : "0.0"}`;
			}
		}
	}

	// Render dynamic SVGs
	renderWagonWheel(match, track);
	renderManhattan(match, track);
	renderWorm(match);
};

/* ==========================================================================
   Match Info Tab populate
   ========================================================================== */
let updateInfoTab = (match, track) => {
	let infoTournament = document.querySelector("#dash-info-tournament");
	let infoVenue = document.querySelector("#dash-info-venue");
	let infoDatetime = document.querySelector("#dash-info-datetime");
	let infoUmpires = document.querySelector("#dash-info-umpires");
	let infoTossWon = document.querySelector("#dash-info-toss-won");
	let infoTossDecision = document.querySelector("#dash-info-toss-decision");
	let infoTarget = document.querySelector("#dash-info-target");
	let infoStatus = document.querySelector("#dash-info-status");

	if (infoTournament) infoTournament.innerText = match.title || "Summer Cup 2025";
	if (infoVenue) infoVenue.innerText = match.venue || "Turf Arena Nagpur";
	if (infoDatetime) infoDatetime.innerText = match.startTime ? match.startTime.replace("T", " ") : "2026-05-30 09:00";
	if (infoUmpires) infoUmpires.innerText = "2 Umpires (Official)";
	if (infoTossWon) infoTossWon.innerText = match.tossWonBy || "-";
	if (infoTossDecision) infoTossDecision.innerText = match.tossDecision ? (match.tossDecision === 'bat' ? 'Batting first' : 'Bowling first') : "-";
	
	if (infoTarget) {
		if (match.runningInnings == 1) {
			infoTarget.innerText = `${match.teamScoreboard[1 - track].totalRunScored + 1} runs`;
		} else {
			infoTarget.innerText = "N/A (Innings 1)";
		}
	}
	
	if (infoStatus) {
		infoStatus.innerText = match.verdictFlag === 4 ? "Completed" : "Running";
		infoStatus.className = match.verdictFlag === 4 ? "text-success fw-bold" : "text-danger fw-bold animate-pulse";
	}
};


let loadFullScorecard = (track) => {
	let match = JSON.parse(localStorage.getItem("match"));

	document.querySelector("#teamOneName").innerHTML = match.teams[0].substring(
		0,
		10
	);
	document.querySelector("#teamTwoName").innerHTML = match.teams[1].substring(
		0,
		10
	);

	if (track == 0) {
		document.querySelector("#teamOneCard").classList.add("bg-dark");
		document.querySelector("#teamOneName").classList.add("text-white");
	} else {
		document.querySelector("#teamTwoCard").classList.add("bg-dark");
		document.querySelector("#teamTwoName").classList.add("text-white");
	}

	let displayBatsman = "";
	let displayBowler = "";
	let yet_to_bat = "";

	let batsmanArray = match.teamLineUp[track];
	batsmanArray.sort((x, y) => {
		if (x.batPosition < y.batPosition) {
			return -1;
		} else if (x.batPosition > y.batPosition) {
			return 1;
		} else {
			return 0;
		}
	});

	for (let batsman of batsmanArray) {
		let batsmanStrikeRate = (
			(batsman.runScored * 100) /
			batsman.ballFaced
		).toFixed(2);
		if (batsman.ballFaced == 0) {
			batsmanStrikeRate = 0.0;
		}

		displayBatsman += `<tr><td>${batsman.name}</td>
			<td>${batsman.status}</td>
			<td>${batsman.runScored}</td>
			<td>${batsman.ballFaced}</td>
			<td>${batsman.ballDotted}</td>
			<td>${batsman.fourHitted}</td>
			<td>${batsman.sixHitted}</td>
			<td>${batsmanStrikeRate}</td><td>`;

		if (batsman.role == "bat") {
			displayBatsman += `<img src="assets/images/batsman.png" width="15" height="15">`;
		} else if (batsman.role == "bowl") {
			displayBatsman += `<img src="assets/images/bowler.png" width="15" height="15">`;
		} else if (batsman.role == "all_r") {
			displayBatsman += `<img src="assets/images/all-rounder.png" width="15" height="15">`;
		} else if (batsman.role == "wk") {
			displayBatsman += `<img src="assets/images/wicket-keeper.png" width="15" height="15">`;
		}

		displayBatsman += "</td></tr>";
	}

	let bowlerArray = match.teamLineUp[1 - track];
	bowlerArray.sort((x, y) => {
		if (x.bowlPosition < y.bowlPosition) {
			return -1;
		} else if (x.bowlPosition > y.bowlPosition) {
			return 1;
		} else {
			return 0;
		}
	});

	for (let bowler of bowlerArray) {
		if (!bowler.hasBowled) {
			continue;
		}
		let bowler_economy = ((bowler.runGiven * 6) / bowler.ballBowled).toFixed(2);
		if (bowler.ballBowled == 0) {
			bowler_economy = "0.00";
		}

		displayBowler += `<tr><td>${bowler.name}</td>
			<td>${parseInt(bowler.ballBowled / 6)}.${bowler.ballBowled % 6}</td>
			<td>${bowler.runGiven}</td>
			<td>${bowler.maidenGiven}</td>
			<td>${bowler.wicketTaken}</td>
			<td>${bowler_economy}</td>
			<td>${bowler.dotGiven}</td>
			<td>${bowler.fourConsidered}</td>
			<td>${bowler.sixConsidered}</td>
			<td>${bowler.wideGiven}</td>
			<td>${bowler.noBallGiven}</td></tr>`;
	}

	document.querySelector("#battingCard").innerHTML = displayBatsman;
	if (match.teams[track] != match.batting && match.runningInnings == 0) {
		// first innings is running & this team is fielding
		document.querySelector("#extraRuns").classList.add("d-none");
		document.querySelector("#scoreRateOver").classList.add("d-none");
		document.querySelector("#bowlingTable").classList.add("d-none");
	} else {
		if (document.querySelector("#extraRuns").classList.contains("d-none")) {
			document.querySelector("#extraRuns").classList.remove("d-none");
			document.querySelector("#scoreRateOver").classList.remove("d-none");
			document.querySelector("#bowlingTable").classList.remove("d-none");
		}
	}
	document.querySelector(
		"#extraRuns"
	).innerHTML = `Extras: ${match.teamScoreboard[track].runsFromExtras}`;

	let crr = (
		(match.teamScoreboard[track].totalRunScored /
			match.teamScoreboard[track].ballsPlayed) *
		6
	).toFixed(2);
	if (match.teamScoreboard[track].ballsPlayed == 0) {
		crr = "0.00";
	}
	let socreRateOverShow = `<b>Score:</b> <span class="text-primary">${match.teamScoreboard[track].totalRunScored} / ${match.teamScoreboard[track].wicketFall}</span> <span class="text-success">|</span> `;

	if (match.teams[track] != match.fielding && match.runningInnings == 1) {
		// second innings is running & this team is fielding
		socreRateOverShow += `Target: ${
			match.teamScoreboard[1 - track].totalRunScored + 1
		} <span class="text-success">|</span> `;
	}

	socreRateOverShow += `Over: ${parseInt(
		match.teamScoreboard[track].ballsPlayed / 6
	)}.${match.teamScoreboard[track].ballsPlayed % 6}(${
		match.noOfOvers
	}) <span class="text-success">|</span> Run rate: ${crr}`;

	if (
		match.teams[track] == match.batting &&
		match.runningInnings == 1 &&
		match.verdictFlag < 4
	) {
		// second innings is running & this team is battin
		let runsNeeded =
			match.teamScoreboard[1 - track].totalRunScored -
			match.teamScoreboard[track].totalRunScored +
			1;
		let remBowls =
			match.noOfOvers * 6 - match.teamScoreboard[track].ballsPlayed;
		let rr = ((runsNeeded / remBowls) * 6).toFixed(2);
		socreRateOverShow += `, Req. rate: ${rr}`;
	}
	document.querySelector("#scoreRateOver").innerHTML = socreRateOverShow;

	document.querySelector("#bowlingCard").innerHTML = displayBowler;
};

let newBatsman = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	let track = match.batting == match.teams[0] ? 0 : 1;

	if (match.teamScoreboard[track].wicketFall + 1 == match.noOfPlayers) {
		// all out
		localStorage.setItem("match", JSON.stringify(match));
		loadScore();
	} else {
		new bootstrap.Modal(document.querySelector("#new-batsman")).show();
		document.querySelector("#batting-modal-message").innerHTML =
			match.lastWicketFallMessage;

		elevenOption = "";
		match.teamLineUp[track].forEach((e) => {
			if (
				!e.gotOut &&
				e.name != match.onStrikeBatsman &&
				e.name != match.nonStrikeBatsman
			) {
				elevenOption += `<option value="${e.name}">${e.name}</option>`;
			}
		});
		document.querySelector("#newBatsman").innerHTML = elevenOption;

		document.querySelector("#setnewBatsman").onclick = () => {
			let newPickedBatsman = document.querySelector("#newBatsman").value;
			match.onStrikeBatsman = newPickedBatsman;
			match.teamScoreboard[track].noOfBatsmanBatted++;

			let batsmanId = match.teamLineUp[track].findIndex(
				(playerObj) => playerObj.name == match.onStrikeBatsman
			);
			match.teamLineUp[track][batsmanId].hasBatted = true;
			match.teamLineUp[track][batsmanId].batPosition =
				match.teamScoreboard[track].noOfBatsmanBatted;
			match.teamLineUp[track][batsmanId].status = "not out";

			localStorage.setItem("match", JSON.stringify(match));
			loadScore();
			overCompletionCheck();
		};
	}
};

let newBowler = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	let track = match.fielding == match.teams[0] ? 0 : 1;

	new bootstrap.Modal(document.querySelector("#new-bowler")).show();
	match.lastBowler = match.onStrikeBowler;

	let elevenOneOption = "";
	match.teamLineUp[track].forEach((e) => {
		if (e.name != match.lastBowler) {
			elevenOneOption += `<option value="${e.name}">${e.name}</option>`;
		}
	});

	document.querySelector("#newBowler").innerHTML = elevenOneOption;
	document.querySelector("#setNewBowler").onclick = () => {
		let newPickedBowler = document.querySelector("#newBowler").value;
		match.onStrikeBowler = newPickedBowler;
		let bowlerId = match.teamLineUp[track].findIndex(
			(playerObj) => playerObj.name == newPickedBowler
		);
		match.teamLineUp[track][bowlerId].hasBowled = true;
		if (match.teamLineUp[track][bowlerId].bowlPosition == 12) {
			match.teamScoreboard[track].noOfBowlerBowled++;
			match.teamLineUp[track][bowlerId].bowlPosition =
				match.teamScoreboard[track].noOfBowlerBowled;
		}
		localStorage.setItem("match", JSON.stringify(match));
		loadScore();
	};
};

let checkMaiden = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	let track = match.batting == match.teams[0] ? 0 : 1;

	let curOver = match.teamScoreboard[track].curOver;
	if (curOver.length == 6) {
		for (let i of curOver) {
			if (
				i.includes("1") ||
				i.includes("2") ||
				i.includes("3") ||
				i.includes("4")
			) {
				return false;
			} else if (i.includes("5") || i.includes("6") || i.includes("7")) {
				return false;
			} else if (i.includes("wd") || i.includes("nb")) {
				return false;
			}
		}
		return true;
	}
};

let overCompletionCheck = () => {
	let match = JSON.parse(localStorage.getItem("match"));
	let track = match.batting == match.teams[0] ? 0 : 1;

	// if over is completed
	if (
		match.teamScoreboard[track].ballsPlayed % 6 == 0 &&
		match.teamScoreboard[track].ballsPlayed > 0
	) {
		let bowlerId = match.teamLineUp[1 - track].findIndex(
			(playerObj) => playerObj.name == match.onStrikeBowler
		);
		// check maiden
		if (checkMaiden()) {
			match.teamLineUp[1 - track][bowlerId].maidenGiven++;
		}

		// Log completed over runs
		let curOverList = match.teamScoreboard[track].curOver || [];
		let overRuns = 0;
		curOverList.forEach(ball => {
			let runsVal = parseInt(ball) || 0;
			if (ball.includes("wd") || ball.includes("nb")) {
				overRuns += 1 + (parseInt(ball) || 0);
			} else {
				overRuns += runsVal;
			}
		});
		match.teamScoreboard[track].completedOversRuns = match.teamScoreboard[track].completedOversRuns || [];
		match.teamScoreboard[track].completedOversRuns.push(overRuns);

		// rotate strike
		[match.onStrikeBatsman, match.nonStrikeBatsman] = [
			match.nonStrikeBatsman,
			match.onStrikeBatsman,
		];
		match.teamScoreboard[track].curOver = [];
		localStorage.setItem("match", JSON.stringify(match));
		// get a new bowler
		if (match.verdictFlag % 2 == 1) {
			newBowler();
		}
	}
};

/* ==========================================================================
   Global telemetry and commentary logger
   ========================================================================== */
let logBallCommentaryAndTelemetry = (type, runs, extraVal, wicketOccurred, wicketDetails) => {
	let match = JSON.parse(localStorage.getItem("match"));
	if (!match) return;

	let track = match.batting == match.teams[0] ? 0 : 1;
	let ballsPlayed = match.teamScoreboard[track].ballsPlayed;
	
	// Determine over number
	let overNum = `${parseInt(ballsPlayed / 6)}.${ballsPlayed % 6}`;

	// Initialize history arrays if not present
	match.commentaryHistory = match.commentaryHistory || [];
	match.teamScoreboard[track].fallOfWickets = match.teamScoreboard[track].fallOfWickets || [];
	match.teamScoreboard[track].partnerships = match.teamScoreboard[track].partnerships || [];
	match.teamScoreboard[track].currentPartnership = match.teamScoreboard[track].currentPartnership || {
		runs: 0,
		balls: 0,
		batsmen: [match.onStrikeBatsman, match.nonStrikeBatsman]
	};

	let event = "";
	let desc = "";
	let angle = null;
	let shotType = "";

	if (wicketOccurred) {
		event = "WICKET!";
		let baseWicketDesc = wicketDetails || match.lastWicketFallMessage || `Wicket falls: ${match.onStrikeBatsman} is out!`;
		desc = baseWicketDesc;

		// Save current partnership to list and reset it
		let p = match.teamScoreboard[track].currentPartnership;
		p.runs += (runs || 0) + (extraVal || 0);
		p.balls += 1;
		match.teamScoreboard[track].partnerships.push(p);

		// Log Fall of Wicket
		match.teamScoreboard[track].fallOfWickets.push({
			wicketNo: match.teamScoreboard[track].wicketFall,
			batsman: match.onStrikeBatsman,
			score: match.teamScoreboard[track].totalRunScored,
			over: overNum
		});

		// Reset current partnership (new batsman will be selected, we will update names then)
		match.teamScoreboard[track].currentPartnership = {
			runs: 0,
			balls: 0,
			batsmen: ["", match.nonStrikeBatsman]
		};
	} else {
		// Update partnership runs and balls
		match.teamScoreboard[track].currentPartnership.runs += (runs || 0) + (extraVal || 0);
		if (type !== "wide") {
			match.teamScoreboard[track].currentPartnership.balls += 1;
		}

		if (type === "wide") {
			event = "WIDE";
			desc = `Wide ball! Bowled too far outside off stump. Bowler must bowl it again.`;
		} else if (type === "noball") {
			event = "NO BALL";
			desc = `No ball! Bowler overstepped the line. Free hit is active!`;
		} else if (type === "bye" || type === "legbye") {
			let totalRuns = (runs || 0) + (extraVal || 0);
			event = `${totalRuns} Extra${totalRuns > 1 ? 's' : ''}`;
			desc = `${totalRuns} run${totalRuns > 1 ? 's' : ''} taken as ${type}s. Sharp running by the batsmen.`;
		} else if (runs === 0) {
			event = "Dot Ball";
			desc = `No run. Excellent delivery on a length, defended solidly by ${match.onStrikeBatsman}.`;
		} else {
			// Runs or boundary
			if (type === "four") {
				event = "FOUR!";
			} else if (type === "six") {
				event = "SIX!";
			} else {
				event = `${runs} Run${runs > 1 ? 's' : ''}`;
			}
			
			// Generate deterministic shot type and angle
			let seed = hashCode(match.onStrikeBatsman + "_" + overNum + "_" + runs);
			let shots = [];
			if (type === "four") {
				shots = [
					{ name: "Cover Drive", angle: 310, desc: "STUNNING! ${batsman} plays a textbook cover drive through the covers for a glorious four!" },
					{ name: "Pull Shot", angle: 135, desc: "POWERFUL! Short delivery, pulled away with great authority by ${batsman} over deep mid-wicket for four." },
					{ name: "Straight Drive", angle: 270, desc: "SHOT! ${batsman} shows a straight face and punches it straight past the bowler for a beautiful boundary." },
					{ name: "Square Cut", angle: 45, desc: "CRACK! Short and wide, and ${batsman} cuts it fiercely past point for a four!" },
					{ name: "On-Drive", angle: 240, desc: "CLASSY! Overpitched on middle, flicked with elegance through mid-on to the boundary!" }
				];
			} else if (type === "six") {
				shots = [
					{ name: "Lofted Drive", angle: 290, desc: "MAMMOTH SIX! ${batsman} advances down the track and lofts it high and handsome over long-off!" },
					{ name: "Slog Sweep", angle: 120, desc: "OUT OF THE GROUND! ${batsman} gets down on one knee and slogs it over deep mid-wicket for a massive six!" },
					{ name: "Hook Shot", angle: 150, desc: "HOOKED FOR SIX! Short ball, and ${batsman} hooks it effortlessly into the stands!" },
					{ name: "Straight Loft", angle: 270, desc: "BOOM! ${batsman} stands tall and smokes it straight down the ground, clearing the sight screen with ease!" }
				];
			} else {
				shots = [
					{ name: "Push to Mid-on", angle: 240, desc: "${batsman} pushes it softly to mid-on and takes a quick single." },
					{ name: "Steer to Third Man", angle: 30, desc: "Cleverly guided! ${batsman} steers the ball down to third man for run(s)." },
					{ name: "Nudge to Mid-wicket", angle: 210, desc: "${batsman} nudges it gently into the leg side gap for run(s)." },
					{ name: "Glance to Fine Leg", angle: 160, desc: "Tucked away off the hips! ${batsman} glances it down to fine leg for run(s)." }
				];
			}
			let selectedShot = shots[seed % shots.length];
			angle = selectedShot.angle;
			shotType = selectedShot.name;
			desc = selectedShot.desc.replace("${batsman}", match.onStrikeBatsman);
			if (runs > 0 && type !== "four" && type !== "six") {
				desc = desc.replace("run(s)", `${runs} run${runs > 1 ? 's' : ''}`);
			}
		}
	}

	match.commentaryHistory.push({
		over: overNum,
		event: event,
		desc: desc,
		type: type,
		angle: angle,
		shotType: shotType
	});

	localStorage.setItem("match", JSON.stringify(match));
};

// Global helper hooks for play.html AJAX subpage loading
window.switchDashboardTab = function(tabName) {
	document.querySelectorAll('.ph-tab-btn').forEach(b => b.classList.remove('active'));
	const activeBtn = document.getElementById('tab-btn-' + tabName);
	if (activeBtn) activeBtn.classList.add('active');

	document.querySelectorAll('.ph-panel').forEach(p => p.classList.add('hidden'));
	const activePanel = document.getElementById('panel-' + tabName);
	if (activePanel) activePanel.classList.remove('hidden');
};

window.handleUndo = function() {
	if (typeof window.undoLastBall === 'function') {
		window.undoLastBall();
	} else {
		if (typeof loadScore === 'function') loadScore();
	}
};

window.triggerOverComplete = function() {
	let match = JSON.parse(localStorage.getItem('match'));
	if (match) {
		if (typeof newBowler === 'function') newBowler();
	}
};


