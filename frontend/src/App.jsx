
import { useEffect, useState } from 'react';
import { api } from './api.js';
import './App.css';

const emptyForm = {
  team_name: '',
  barangay: '',
  coach: '',
};

const emptyBoxScoreForm = {
  game_id: '',
  player_id: '',
  points: '',
  rebounds: '',
  assists: '',
};
const emptyPlayerForm = {
  player_name: '',
  team_id: '',
  jersey_number: '',
  position: '',
};
const emptyGameForm = {
  home_team_id: '',
  away_team_id: '',
  game_date: '',
  assigned_scorer_id: '',
  status: 'scheduled',
};

function formatAverage(value) {
  return Number(value || 0).toFixed(2);
}

function LeaderList({ title, leaders, statistic }) {
  return (
    <section className="leader-card">
      <h3>{title}</h3>

      {leaders.length === 0 ? (
        <p className="empty-message">No statistics available yet.</p>
      ) : (
        <div className="leader-list">
          {leaders.map((player, index) => (
            <div className="leader-item" key={player.id}>
              <span className="leader-rank">#{index + 1}</span>

              <div className="leader-player">
                <strong>{player.player_name}</strong>
                <small>{player.team_name}</small>
              </div>

              <strong className="leader-average">
                {formatAverage(player.average)}
                <small>{statistic}</small>
              </strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [isPublicViewer, setIsPublicViewer] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  // PLAYER MANAGEMENT
  const [managedPlayers, setManagedPlayers] = useState([]);
  const [playerTeamOptions, setPlayerTeamOptions] = useState([]);
  const [playerManagementLoading, setPlayerManagementLoading] = useState(false);
  const [playerManagementSaving, setPlayerManagementSaving] = useState(false);
  const [playerManagementError, setPlayerManagementError] = useState('');
  const [playerManagementMessage, setPlayerManagementMessage] = useState('');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerPage, setPlayerPage] = useState(1);
  const [playerPagination, setPlayerPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
  });
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [deletingPlayer, setDeletingPlayer] = useState(false);
  const [playerForm, setPlayerForm] = useState(emptyPlayerForm);

  // PLAYER STATISTICS
  const [playerStats, setPlayerStats] = useState([]);
  const [leagueLeaders, setLeagueLeaders] = useState({
    points: [],
    rebounds: [],
    assists: [],
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  // TEAM STANDINGS
  const [teamStandings, setTeamStandings] = useState([]);
  const [standingsLoading, setStandingsLoading] = useState(false);
  const [standingsError, setStandingsError] = useState('');

  // BOX SCORES
  const [boxScores, setBoxScores] = useState([]);
  const [boxScoreGames, setBoxScoreGames] = useState([]);
  const [boxScorePlayers, setBoxScorePlayers] = useState([]);
  const [boxScoreLoading, setBoxScoreLoading] = useState(false);
  const [boxScoreSaving, setBoxScoreSaving] = useState(false);
  const [boxScoreError, setBoxScoreError] = useState('');
  const [boxScoreMessage, setBoxScoreMessage] = useState('');
  const [boxScoreSearch, setBoxScoreSearch] = useState('');
  const [boxScorePage, setBoxScorePage] = useState(1);
  const [boxScorePagination, setBoxScorePagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
  });
  const [editingBoxScoreId, setEditingBoxScoreId] = useState(null);
  const [boxScoreDeleteLoading, setBoxScoreDeleteLoading] = useState(false);

  const [boxScoreForm, setBoxScoreForm] = useState(emptyBoxScoreForm);

  // GAME SCHEDULE MANAGEMENT
  const [gameSchedules, setGameSchedules] = useState([]);
  const [gameScorers, setGameScorers] = useState([]);
  const [gameLoading, setGameLoading] = useState(false);
  const [gameSaving, setGameSaving] = useState(false);
  const [gameDeleting, setGameDeleting] = useState(false);
  const [gameError, setGameError] = useState('');
  const [gameMessage, setGameMessage] = useState('');
  const [gameSearch, setGameSearch] = useState('');
  const [gamePage, setGamePage] = useState(1);
  const [gamePagination, setGamePagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
  });
  const [editingGameId, setEditingGameId] = useState(null);
  const [gameForm, setGameForm] = useState(emptyGameForm);

  const isAdmin = user?.role === 'admin';

  const selectedBoxScoreGame = boxScoreGames.find(
    (game) => Number(game.id) === Number(boxScoreForm.game_id)
  );

  const eligibleBoxScorePlayers = selectedBoxScoreGame
    ? boxScorePlayers.filter(
      (player) =>
        Number(player.team_id) === Number(selectedBoxScoreGame.home_team_id) ||
        Number(player.team_id) === Number(selectedBoxScoreGame.away_team_id)
    )
    : [];

  // Load teams from the PHP API.
  async function loadTeams(searchText = search) {
    try {
      setLoading(true);
      setError('');

      const query = new URLSearchParams({
        search: searchText,
        page: '1',
      });

      const data = await api.get(`teams.php?${query.toString()}`);

      setTeams(Array.isArray(data.teams) ? data.teams : []);
    } catch (err) {
      setError(err.message || 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }


  // Load player statistics and league leaders.
  async function loadStats() {
    try {
      setStatsLoading(true);
      setStatsError('');

      const data = await api.get('stats.php?page=1');

      setPlayerStats(
        Array.isArray(data.players) ? data.players : []
      );

      setLeagueLeaders({
        points: data.league_leaders?.points || [],
        rebounds: data.league_leaders?.rebounds || [],
        assists: data.league_leaders?.assists || [],
      });
    } catch (err) {
      setStatsError(
        err.message || 'Unable to load player statistics.'
      );
    } finally {
      setStatsLoading(false);
    }
  }

  // Load public team standings.
  async function loadStandings() {
    try {
      setStandingsLoading(true);
      setStandingsError('');

      const data = await api.get('standing.php');

      setTeamStandings(
        Array.isArray(data.standings) ? data.standings : []
      );
    } catch (err) {
      setStandingsError(
        err.message || 'Unable to load team standings.'
      );
    } finally {
      setStandingsLoading(false);
    }
  }

  // Load players and team options for Player Management.
  async function loadManagedPlayers(searchText = playerSearch, page = playerPage) {
    try {
      setPlayerManagementLoading(true);
      setPlayerManagementError('');

      const query = new URLSearchParams({
        search: searchText,
        page: String(page),
      });

      const [playerData, teamData] = await Promise.all([
        api.get(`players.php?${query.toString()}`),
        api.get('teams.php?page=1'),
      ]);

      setManagedPlayers(
        Array.isArray(playerData.players) ? playerData.players : []
      );

      setPlayerTeamOptions(
        Array.isArray(teamData.teams) ? teamData.teams : []
      );

      setPlayerPagination(
        playerData.pagination || {
          current_page: 1,
          total_pages: 1,
          total_records: 0,
        }
      );
    } catch (err) {
      setPlayerManagementError(
        err.message || 'Unable to load players.'
      );
    } finally {
      setPlayerManagementLoading(false);
    }
  }

  // Update player form fields.
  function handlePlayerFormChange(e) {
    const { name, value } = e.target;

    setPlayerForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add or update a player.
  async function handleSavePlayer(e) {
    e.preventDefault();

    if (
      !playerForm.player_name.trim() ||
      !playerForm.team_id ||
      !playerForm.jersey_number ||
      !playerForm.position
    ) {
      setPlayerManagementError('Please complete all player fields.');
      return;
    }

    const playerData = {
      player_name: playerForm.player_name.trim(),
      team_id: Number(playerForm.team_id),
      jersey_number: Number(playerForm.jersey_number),
      position: playerForm.position,
    };

    if (
      !Number.isInteger(playerData.jersey_number) ||
      playerData.jersey_number <= 0
    ) {
      setPlayerManagementError('Jersey number must be a positive whole number.');
      return;
    }

    try {
      setPlayerManagementSaving(true);
      setPlayerManagementError('');
      setPlayerManagementMessage('');

      if (editingPlayerId !== null) {
        await api.put(
          `players.php?id=${editingPlayerId}`,
          playerData
        );

        setPlayerManagementMessage('Player updated successfully!');
      } else {
        await api.post('players.php', playerData);

        setPlayerManagementMessage('Player added successfully!');
      }

      setPlayerForm(emptyPlayerForm);
      setEditingPlayerId(null);

      await loadManagedPlayers(playerSearch, playerPage);
      await loadStats();
      await loadBoxScores(boxScoreSearch, boxScorePage);
    } catch (err) {
      setPlayerManagementError(
        err.message || 'Unable to save player.'
      );
    } finally {
      setPlayerManagementSaving(false);
    }
  }

  // Load selected player information into the form.
  function handleEditPlayer(player) {
    setEditingPlayerId(player.id);

    setPlayerForm({
      player_name: player.player_name || '',
      team_id: String(player.team_id),
      jersey_number: String(player.jersey_number),
      position: player.position || '',
    });

    setPlayerManagementError('');
    setPlayerManagementMessage('');
  }

  // Cancel player editing.
  function cancelPlayerEdit() {
    setEditingPlayerId(null);
    setPlayerForm(emptyPlayerForm);
    setPlayerManagementError('');
    setPlayerManagementMessage('');
  }

  // Delete a player.
  async function handleDeletePlayer(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this player?'
    );

    if (!confirmed) return;

    try {
      setDeletingPlayer(true);
      setPlayerManagementError('');
      setPlayerManagementMessage('');

      await api.del(`players.php?id=${id}`);

      setPlayerManagementMessage('Player deleted successfully!');

      await loadManagedPlayers(playerSearch, playerPage);
      await loadStats();
      await loadBoxScores(boxScoreSearch, boxScorePage);
    } catch (err) {
      setPlayerManagementError(
        err.message || 'Unable to delete player.'
      );
    } finally {
      setDeletingPlayer(false);
    }
  }

  // Search players.
  async function handlePlayerSearch(e) {
    e.preventDefault();

    setPlayerPage(1);
    await loadManagedPlayers(playerSearch, 1);
  }


  // Load game schedules, teams, and scorer accounts.
  async function loadGameSchedules(
    searchText = gameSearch,
    page = gamePage
  ) {
    try {
      setGameLoading(true);
      setGameError('');

      const query = new URLSearchParams({
        search: searchText,
        page: String(page),
      });

      const [gameData, teamData, scorerData] = await Promise.all([
        api.get(`games.php?${query.toString()}`),
        api.get('teams.php?page=1'),
        api.get('scorers.php'),
      ]);

      setGameSchedules(
        Array.isArray(gameData.games) ? gameData.games : []
      );

      setPlayerTeamOptions(
        Array.isArray(teamData.teams) ? teamData.teams : []
      );

      setGameScorers(
        Array.isArray(scorerData.scorers) ? scorerData.scorers : []
      );

      setGamePagination(
        gameData.pagination || {
          current_page: 1,
          total_pages: 1,
          total_records: 0,
        }
      );
    } catch (err) {
      setGameError(err.message || 'Unable to load game schedules.');
    } finally {
      setGameLoading(false);
    }
  }

  // Update game form fields.
  function handleGameFormChange(e) {
    const { name, value } = e.target;

    setGameForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add or update a game schedule.
  async function handleSaveGame(e) {
    e.preventDefault();

    if (
      !gameForm.home_team_id ||
      !gameForm.away_team_id ||
      !gameForm.game_date ||
      !gameForm.assigned_scorer_id
    ) {
      setGameError('Please complete all game schedule fields.');
      return;
    }

    if (gameForm.home_team_id === gameForm.away_team_id) {
      setGameError('Home team and away team must be different.');
      return;
    }

    const gameData = {
      home_team_id: Number(gameForm.home_team_id),
      away_team_id: Number(gameForm.away_team_id),
      game_date: gameForm.game_date.replace('T', ' ') + ':00',
      assigned_scorer_id: Number(gameForm.assigned_scorer_id),
      status: gameForm.status,
    };

    try {
      setGameSaving(true);
      setGameError('');
      setGameMessage('');

      if (editingGameId !== null) {
        await api.put(`games.php?id=${editingGameId}`, gameData);
        setGameMessage('Game schedule updated successfully!');
      } else {
        await api.post('games.php', gameData);
        setGameMessage('Game schedule added successfully!');
      }

      setGameForm(emptyGameForm);
      setEditingGameId(null);

      await loadGameSchedules(gameSearch, gamePage);
      await loadBoxScores(boxScoreSearch, boxScorePage);
    } catch (err) {
      setGameError(err.message || 'Unable to save game schedule.');
    } finally {
      setGameSaving(false);
    }
  }

  // Load selected game into the form.
  function handleEditGame(game) {
    setEditingGameId(game.id);

    setGameForm({
      home_team_id: String(game.home_team_id),
      away_team_id: String(game.away_team_id),
      game_date: game.game_date.replace(' ', 'T').slice(0, 16),
      assigned_scorer_id: String(game.assigned_scorer_id),
      status: game.status,
    });

    setGameError('');
    setGameMessage('');
  }

  // Cancel game editing.
  function cancelGameEdit() {
    setEditingGameId(null);
    setGameForm(emptyGameForm);
    setGameError('');
    setGameMessage('');
  }

  // Delete a game schedule.
  async function handleDeleteGame(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this game schedule?'
    );

    if (!confirmed) return;

    try {
      setGameDeleting(true);
      setGameError('');
      setGameMessage('');

      await api.del(`games.php?id=${id}`);

      setGameMessage('Game schedule deleted successfully!');

      await loadGameSchedules(gameSearch, gamePage);
      await loadBoxScores(boxScoreSearch, boxScorePage);
    } catch (err) {
      setGameError(err.message || 'Unable to delete game schedule.');
    } finally {
      setGameDeleting(false);
    }
  }

  // Search game schedules.
  async function handleGameSearch(e) {
    e.preventDefault();

    setGamePage(1);
    await loadGameSchedules(gameSearch, 1);
  }


  // Load box scores, games, and players.
  async function loadBoxScores(
    searchText = boxScoreSearch,
    page = boxScorePage
  ) {
    try {
      setBoxScoreLoading(true);
      setBoxScoreError('');

      const query = new URLSearchParams({
        search: searchText,
        page: String(page),
      });

      const [scoreData, gameData, playerData] = await Promise.all([
        api.get(`box_scores.php?${query.toString()}`),
        api.get('games.php?page=1'),
        api.get('players.php?page=1'),
      ]);

      setBoxScores(
        Array.isArray(scoreData.box_scores) ? scoreData.box_scores : []
      );

      setBoxScorePagination(
        scoreData.pagination || {
          current_page: 1,
          total_pages: 1,
          total_records: 0,
        }
      );

      // Scorers can select only games assigned to their account.
      const availableGames = Array.isArray(gameData.games)
        ? gameData.games
        : [];

      setBoxScoreGames(
        user?.role === 'scorer'
          ? availableGames.filter(
            (game) =>
              Number(game.assigned_scorer_id) === Number(user.id)
          )
          : availableGames
      );

      setBoxScorePlayers(
        Array.isArray(playerData.players) ? playerData.players : []
      );
    } catch (err) {
      setBoxScoreError(err.message || 'Unable to load box scores.');
    } finally {
      setBoxScoreLoading(false);
    }
  }

  // Update box score form fields.
  function handleBoxScoreFormChange(e) {
    const { name, value } = e.target;

    setBoxScoreForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add or update a box score.
  async function handleSaveBoxScore(e) {
    e.preventDefault();

    if (
      !boxScoreForm.game_id ||
      !boxScoreForm.player_id ||
      boxScoreForm.points === '' ||
      boxScoreForm.rebounds === '' ||
      boxScoreForm.assists === ''
    ) {
      setBoxScoreError('Please complete all box score fields.');
      return;
    }

    const scoreData = {
      points: Number(boxScoreForm.points),
      rebounds: Number(boxScoreForm.rebounds),
      assists: Number(boxScoreForm.assists),
    };

    if (
      !Number.isInteger(scoreData.points) ||
      !Number.isInteger(scoreData.rebounds) ||
      !Number.isInteger(scoreData.assists) ||
      scoreData.points < 0 ||
      scoreData.rebounds < 0 ||
      scoreData.assists < 0
    ) {
      setBoxScoreError('Statistics must be non-negative whole numbers.');
      return;
    }

    try {
      setBoxScoreSaving(true);
      setBoxScoreError('');
      setBoxScoreMessage('');

      if (editingBoxScoreId !== null) {
        await api.put(
          `box_scores.php?id=${editingBoxScoreId}`,
          scoreData
        );

        setBoxScoreMessage('Box score updated successfully!');
      } else {
        await api.post('box_scores.php', {
          ...scoreData,
          game_id: Number(boxScoreForm.game_id),
          player_id: Number(boxScoreForm.player_id),
        });

        setBoxScoreMessage('Box score added successfully!');
      }

      setBoxScoreForm(emptyBoxScoreForm);
      setEditingBoxScoreId(null);

      await loadBoxScores(boxScoreSearch, boxScorePage);
      await loadStats();
    } catch (err) {
      setBoxScoreError(err.message || 'Unable to save box score.');
    } finally {
      setBoxScoreSaving(false);
    }
  }

  // Load a box score into the form for editing.
  function handleEditBoxScore(score) {
    setEditingBoxScoreId(score.id);

    setBoxScoreForm({
      game_id: String(score.game_id),
      player_id: String(score.player_id),
      points: String(score.points),
      rebounds: String(score.rebounds),
      assists: String(score.assists),
    });

    setBoxScoreError('');
    setBoxScoreMessage('');
  }

  // Cancel box score editing.
  function cancelBoxScoreEdit() {
    setEditingBoxScoreId(null);
    setBoxScoreForm(emptyBoxScoreForm);
    setBoxScoreError('');
    setBoxScoreMessage('');
  }

  // Delete a box score.
  async function handleDeleteBoxScore(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this box score?'
    );

    if (!confirmed) return;

    try {
      setBoxScoreDeleteLoading(true);
      setBoxScoreError('');
      setBoxScoreMessage('');

      await api.del(`box_scores.php?id=${id}`);

      setBoxScoreMessage('Box score deleted successfully!');

      await loadBoxScores(boxScoreSearch, boxScorePage);
      await loadStats();
    } catch (err) {
      setBoxScoreError(err.message || 'Unable to delete box score.');
    } finally {
      setBoxScoreDeleteLoading(false);
    }
  }

  // Search box scores.
  async function handleBoxScoreSearch(e) {
    e.preventDefault();
    setBoxScorePage(1);
    await loadBoxScores(boxScoreSearch, 1);
  }

  // Check whether a session already exists.
  useEffect(() => {
    async function checkSession() {
      try {
        const data = await api.get('me.php');
        setUser(data.user);
      } catch {
        setUser(null);
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  // Load data after login.
  useEffect(() => {
    if (user) {
      loadTeams('');
      loadStats();
      loadStandings();
      loadBoxScores('', 1);
      setBoxScorePage(1);

      if (user.role === 'admin') {
        setGameSearch('');
        setGamePage(1);
        setGameForm(emptyGameForm);
        setEditingGameId(null);
        loadGameSchedules('', 1);
        setPlayerSearch('');
        setPlayerPage(1);
        setPlayerForm(emptyPlayerForm);
        setEditingPlayerId(null);
        loadManagedPlayers('', 1);
      } else {
        setGameSchedules([]);
        setGameScorers([]);
        setManagedPlayers([]);
        setPlayerTeamOptions([]);
      }
    } else {
      setTeams([]);
      setBoxScores([]);
      setBoxScoreGames([]);
      setBoxScorePlayers([]);
      setManagedPlayers([]);
      setPlayerTeamOptions([]);
      setGameSchedules([]);
      setGameScorers([]);
    }
  }, [user]);

  // Open the public statistics dashboard without logging in.
  async function handlePublicView() {
    setError('');
    setMessage('');
    setIsPublicViewer(true);
    await loadStats();
    await loadStandings();
  }

  // Return to the login page from public view.
  function exitPublicView() {
    setIsPublicViewer(false);
    setPlayerStats([]);
    setLeagueLeaders({
      points: [],
      rebounds: [],
      assists: [],
    });
    setStatsError('');
  }

  // Login function.
  async function handleLogin(e) {
    e.preventDefault();

    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    try {
      setLoginLoading(true);
      setError('');
      setMessage('');

      const data = await api.post('login.php', {
        username: username.trim(),
        password,
      });

      setUser(data.user);
      setIsPublicViewer(false);
      setPassword('');
      setUsername('');
      setShowPassword(false);
      setMessage('Login successful!');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoginLoading(false);
    }
  }

  // Logout function.
  async function handleLogout() {
    try {
      setError('');
      await api.post('logout.php', {});
      setMessage('');
    } catch (err) {
      setError(err.message || 'Unable to log out.');
    } finally {
      setUser(null);
      setIsPublicViewer(false);
      setTeams([]);
      setPlayerStats([]);
      setLeagueLeaders({
        points: [],
        rebounds: [],
        assists: [],
      });
      setBoxScores([]);
      setBoxScoreGames([]);
      setBoxScorePlayers([]);
      setBoxScoreForm(emptyBoxScoreForm);
      setEditingBoxScoreId(null);
      setSearch('');
      setForm(emptyForm);
      setEditingId(null);
    }
  }

  // Update the team form fields.
  function handleFormChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Add a new team or update an existing team.
  async function handleSaveTeam(e) {
    e.preventDefault();

    if (
      !form.team_name.trim() ||
      !form.barangay.trim() ||
      !form.coach.trim()
    ) {
      setError('Please complete all team fields.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      if (editingId !== null) {
        await api.put(`teams.php?id=${editingId}`, form);
        setMessage('Team updated successfully!');
      } else {
        await api.post('teams.php', form);
        setMessage('Team added successfully!');
      }

      setForm(emptyForm);
      setEditingId(null);

      await loadTeams(search);
    } catch (err) {
      setError(err.message || 'Unable to save team.');
    } finally {
      setSaving(false);
    }
  }

  // Put the selected team's information into the form for editing.
  function handleEdit(team) {
    setEditingId(team.id);

    setForm({
      team_name: team.team_name || '',
      barangay: team.barangay || '',
      coach: team.coach || '',
    });

    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Cancel team editing.
  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setMessage('');
  }

  // Delete a team.
  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this team?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      await api.del(`teams.php?id=${id}`);

      setMessage('Team deleted successfully!');
      await loadTeams(search);
    } catch (err) {
      setError(err.message || 'Unable to delete team.');
    }
  }

  // Search teams.
  async function handleSearch(e) {
    e.preventDefault();
    await loadTeams(search);
  }

  // Show loading screen while checking the session.
  if (checkingSession) {
    return (
      <div className="loading-screen">
        <h2>🏀 StatLumina</h2>
        <p>Checking your session...</p>
      </div>
    );
  }

  // LOGIN PAGE
  if (!user && !isPublicViewer) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-icon">
            <span>🏀</span>
          </div>

          <h1>StatLumina</h1>

          <p className="login-subtitle">
            Basketball Team Management System
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={50}
              autoComplete="username"
              required
            />

            <label htmlFor="password">Password</label>

            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              {/* Eye icon toggle */}
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  // Normal eye - password visible
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  // Slashed eye - password hidden
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                    <path d="M9.9 5.2A11 11 0 0112 5c5 0 9 7 9 7a15 15 0 01-3.1 3.7M6.2 6.2C3.6 8 3 12 3 12s3 7 9 7a9 9 0 004-.9" />
                  </svg>
                )}
              </button>
            </div>
            {error && (
              <p className="error-message">{error}</p>
            )}

            <button
              className="primary-button login-button"
              type="submit"
              disabled={loginLoading}
            >
              {loginLoading ? 'Logging in...' : 'LOGIN'}
            </button>
          </form>

          {/* TEST ACCOUNTS */}
          <div className="test-accounts">
            <h3>Test Accounts</h3>

            <div className="account-item">
              <strong>Administrator</strong>
              <p>Username: admin</p>
              <p>Password: admin123</p>
            </div>

            <div className="account-item">
              <strong>Scorer</strong>
              <p>Username: scorer</p>
              <p>Password: scorer123</p>
            </div>
          </div>

          <button
            className="secondary-button public-view-button"
            type="button"
            onClick={handlePublicView}
          >
            Continue as Public Viewer
          </button>

          <p className="login-footer">
            Authorized users can log in. Public visitors can view statistics.
          </p>
        </section>
      </main>
    );
  }

  // DASHBOARD
  return (
    <main className="app-container">
      <header className="topbar">
        <div>
          <h1>🏀 StatLumina</h1>
          <p>Basketball Team Management System</p>
        </div>

        <div className="user-area">
          <div className="user-info">
            <strong>
              {isPublicViewer ? 'Public Viewer' : user.username}
            </strong>
            <span className="role-label">
              {isPublicViewer ? 'Public / Viewer' : user.role}
            </span>
          </div>

          {isPublicViewer ? (
            <button
              className="logout-button"
              type="button"
              onClick={exitPublicView}
            >
              Back to Login
            </button>
          ) : (
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
            >
              Logout
            </button>
          )}
        </div>
      </header>

      <section className="dashboard-content">
        {error && <p className="error-message">{error}</p>}
        {message && <p className="success-message">{message}</p>}

        {/* REGISTERED TEAMS - HIDDEN FROM PUBLIC VIEW */}
        {!isPublicViewer && (
          <>
            <div className="section-heading">
              <div>
                <h2>Registered Teams</h2>
                <p>Manage and view basketball teams.</p>
              </div>

              <button
                className="secondary-button"
                type="button"
                onClick={() => loadTeams(search)}
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh Teams'}
              </button>
            </div>

            {/* ADMIN ONLY: ADD AND EDIT TEAMS */}
            {isAdmin && (
              <section className="form-card">
                <h3>
                  {editingId !== null ? 'Edit Team' : 'Add New Team'}
                </h3>

                <form onSubmit={handleSaveTeam}>
                  <div className="form-grid">
                    <div>
                      <label htmlFor="team_name">Team Name</label>
                      <input
                        id="team_name"
                        name="team_name"
                        type="text"
                        placeholder="Example: Lions"
                        value={form.team_name}
                        onChange={handleFormChange}
                        maxLength={100}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="barangay">Barangay</label>
                      <input
                        id="barangay"
                        name="barangay"
                        type="text"
                        placeholder="Enter barangay"
                        value={form.barangay}
                        onChange={handleFormChange}
                        maxLength={100}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="coach">Coach</label>
                      <input
                        id="coach"
                        name="coach"
                        type="text"
                        placeholder="Enter coach name"
                        value={form.coach}
                        onChange={handleFormChange}
                        maxLength={100}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      type="submit"
                      className="primary-button"
                      disabled={saving}
                    >
                      {saving
                        ? 'Saving...'
                        : editingId !== null
                          ? 'Update Team'
                          : 'Add Team'}
                    </button>

                    {editingId !== null && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </section>
            )}

            {/* SEARCH TEAMS */}
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="search"
                placeholder="Search team, barangay, or coach..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <button type="submit" className="primary-button">
                Search
              </button>
            </form>

            <div className="team-count">
              {teams.length} team(s) displayed
            </div>

            {/* TEAM LIST */}
            {loading ? (
              <p className="empty-message">Loading teams...</p>
            ) : teams.length === 0 ? (
              <p className="empty-message">No teams found.</p>
            ) : (
              <div className="team-grid">
                {teams.map((team) => (
                  <article className="team-card" key={team.id}>
                    <div className="team-card-heading">
                      <div className="team-icon">&#127936;</div>
                      <span className="team-id">
                        Team #{team.id}
                      </span>
                    </div>

                    <h3>{team.team_name}</h3>

                    <p>
                      <strong>Barangay:</strong> {team.barangay}
                    </p>

                    <p>
                      <strong>Coach:</strong> {team.coach}
                    </p>

                    {/* ADMIN ONLY: EDIT AND DELETE */}
                    {isAdmin && (
                      <div className="team-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => handleEdit(team)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(team.id)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* PLAYER MANAGEMENT - ADMIN ONLY */}
        {isAdmin && (
          <section className="statistics-section">
            <div className="section-heading">
              <div>
                <h2>Player Management</h2>
                <p>Add, update, and manage registered basketball players.</p>
              </div>

              <button
                className="secondary-button"
                type="button"
                onClick={() => loadManagedPlayers(playerSearch, playerPage)}
                disabled={playerManagementLoading}
              >
                {playerManagementLoading ? 'Refreshing...' : 'Refresh Players'}
              </button>
            </div>

            {playerManagementError && (
              <p className="error-message">{playerManagementError}</p>
            )}

            {playerManagementMessage && (
              <p className="success-message">{playerManagementMessage}</p>
            )}

            {/* ADD AND EDIT PLAYER */}
            <section className="form-card">
              <h3>
                {editingPlayerId !== null ? 'Edit Player' : 'Add New Player'}
              </h3>

              <form onSubmit={handleSavePlayer}>
                <div className="form-grid">
                  <div>
                    <label htmlFor="player_name">Player Name</label>
                    <input
                      id="player_name"
                      name="player_name"
                      type="text"
                      placeholder="Enter player name"
                      value={playerForm.player_name}
                      onChange={handlePlayerFormChange}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="player_team_id">Team</label>
                    <select
                      id="player_team_id"
                      name="team_id"
                      value={playerForm.team_id}
                      onChange={handlePlayerFormChange}
                      required
                    >
                      <option value="">Select a team</option>

                      {playerTeamOptions.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.team_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="jersey_number">Jersey Number</label>
                    <input
                      id="jersey_number"
                      name="jersey_number"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Example: 23"
                      value={playerForm.jersey_number}
                      onChange={handlePlayerFormChange}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="player_position">Position</label>
                    <select
                      id="player_position"
                      name="position"
                      value={playerForm.position}
                      onChange={handlePlayerFormChange}
                      required
                    >
                      <option value="">Select position</option>
                      <option value="PG">Point Guard (PG)</option>
                      <option value="SG">Shooting Guard (SG)</option>
                      <option value="SF">Small Forward (SF)</option>
                      <option value="PF">Power Forward (PF)</option>
                      <option value="C">Center (C)</option>
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={playerManagementSaving}
                  >
                    {playerManagementSaving
                      ? 'Saving...'
                      : editingPlayerId !== null
                        ? 'Update Player'
                        : 'Add Player'}
                  </button>

                  {editingPlayerId !== null && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={cancelPlayerEdit}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* SEARCH PLAYERS */}
            <form className="search-form" onSubmit={handlePlayerSearch}>
              <input
                type="search"
                placeholder="Search player or team..."
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
              />

              <button type="submit" className="primary-button">
                Search
              </button>
            </form>

            <div className="team-count">
              {playerPagination.total_records || 0} player(s) found
            </div>

            {/* PLAYER TABLE */}
            {playerManagementLoading ? (
              <p className="empty-message">Loading players...</p>
            ) : managedPlayers.length === 0 ? (
              <p className="empty-message">No players found.</p>
            ) : (
              <div className="stats-table-wrapper">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>Team</th>
                      <th>Jersey</th>
                      <th>Position</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {managedPlayers.map((player) => (
                      <tr key={player.id}>
                        <td>{player.player_name}</td>
                        <td>{player.team_name}</td>
                        <td>{player.jersey_number}</td>
                        <td>{player.position}</td>

                        <td>
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() => handleEditPlayer(player)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            onClick={() => handleDeletePlayer(player.id)}
                            disabled={deletingPlayer}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* PLAYER PAGINATION */}
            {playerPagination.total_pages > 1 && (
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={playerPage <= 1 || playerManagementLoading}
                  onClick={async () => {
                    const nextPage = playerPage - 1;
                    setPlayerPage(nextPage);
                    await loadManagedPlayers(playerSearch, nextPage);
                  }}
                >
                  Previous
                </button>

                <span>
                  Page {playerPagination.current_page} of {playerPagination.total_pages}
                </span>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={
                    playerPage >= playerPagination.total_pages ||
                    playerManagementLoading
                  }
                  onClick={async () => {
                    const nextPage = playerPage + 1;
                    setPlayerPage(nextPage);
                    await loadManagedPlayers(playerSearch, nextPage);
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}

        {/* GAME SCHEDULE MANAGEMENT - ADMIN ONLY */}
        {isAdmin && (
          <section className="statistics-section">
            <div className="section-heading">
              <div>
                <h2>Game Schedule Management</h2>
                <p>Add, update, and manage basketball game schedules.</p>
              </div>

              <button
                className="secondary-button"
                type="button"
                onClick={() => loadGameSchedules(gameSearch, gamePage)}
                disabled={gameLoading}
              >
                {gameLoading ? 'Loading...' : 'Refresh Schedules'}
              </button>
            </div>

            {gameError && (
              <p className="error-message">{gameError}</p>
            )}

            {gameMessage && (
              <p className="success-message">{gameMessage}</p>
            )}

            <section className="form-card">
              <h3>
                {editingGameId !== null
                  ? 'Edit Game Schedule'
                  : 'Add New Game Schedule'}
              </h3>

              <form onSubmit={handleSaveGame}>
                <div className="form-grid">
                  <div>
                    <label htmlFor="home_team_id">Home Team</label>
                    <select
                      id="home_team_id"
                      name="home_team_id"
                      value={gameForm.home_team_id}
                      onChange={handleGameFormChange}
                      required
                    >
                      <option value="">Select home team</option>
                      {playerTeamOptions.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.team_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="away_team_id">Away Team</label>
                    <select
                      id="away_team_id"
                      name="away_team_id"
                      value={gameForm.away_team_id}
                      onChange={handleGameFormChange}
                      required
                    >
                      <option value="">Select away team</option>
                      {playerTeamOptions.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.team_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="game_date">Game Date and Time</label>
                    <input
                      id="game_date"
                      name="game_date"
                      type="datetime-local"
                      value={gameForm.game_date}
                      onChange={handleGameFormChange}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="assigned_scorer_id">
                      Assigned Scorer
                    </label>
                    <select
                      id="assigned_scorer_id"
                      name="assigned_scorer_id"
                      value={gameForm.assigned_scorer_id}
                      onChange={handleGameFormChange}
                      required
                    >
                      <option value="">Select scorer</option>
                      {gameScorers.map((scorer) => (
                        <option key={scorer.id} value={scorer.id}>
                          {scorer.username}
                        </option>
                      ))}
                    </select>
                  </div>

                  {editingGameId !== null && (
                    <div>
                      <label htmlFor="game_status">Game Status</label>
                      <select
                        id="game_status"
                        name="status"
                        value={gameForm.status}
                        onChange={handleGameFormChange}
                        required
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={gameSaving}
                  >
                    {gameSaving
                      ? 'Saving...'
                      : editingGameId !== null
                        ? 'Update Schedule'
                        : 'Add Schedule'}
                  </button>

                  {editingGameId !== null && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={cancelGameEdit}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <form className="search-form" onSubmit={handleGameSearch}>
              <input
                type="text"
                placeholder="Search team or scorer..."
                value={gameSearch}
                onChange={(e) => setGameSearch(e.target.value)}
              />

              <button type="submit" className="secondary-button">
                Search
              </button>
            </form>

            <p className="team-count">
              {gamePagination.total_records || 0} game schedule(s) found
            </p>

            {gameLoading ? (
              <p className="empty-message">Loading game schedules...</p>
            ) : gameSchedules.length === 0 ? (
              <p className="empty-message">No game schedules found.</p>
            ) : (
              <div className="stats-table-wrapper">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Game</th>
                      <th>Date and Time</th>
                      <th>Assigned Scorer</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {gameSchedules.map((game) => (
                      <tr key={game.id}>
                        <td>
                          {game.home_team} vs {game.away_team}
                        </td>
                        <td>{game.game_date}</td>
                        <td>{game.scorer_username}</td>
                        <td>
                          {game.status.charAt(0).toUpperCase() +
                            game.status.slice(1)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() => handleEditGame(game)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            disabled={gameDeleting}
                            onClick={() => handleDeleteGame(game.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {gamePagination.total_pages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={gamePage <= 1 || gameLoading}
                  onClick={async () => {
                    const previousPage = gamePage - 1;
                    setGamePage(previousPage);
                    await loadGameSchedules(gameSearch, previousPage);
                  }}
                >
                  Previous
                </button>

                <span>
                  Page {gamePagination.current_page} of{' '}
                  {gamePagination.total_pages}
                </span>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={
                    gamePage >= gamePagination.total_pages || gameLoading
                  }
                  onClick={async () => {
                    const nextPage = gamePage + 1;
                    setGamePage(nextPage);
                    await loadGameSchedules(gameSearch, nextPage);
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}

        {/* BOX SCORES - ADMIN AND SCORER */}
        {!isPublicViewer && (
          <section className="statistics-section">
            <div className="section-heading">
              <div>
                <h2>Box Scores</h2>
                <p>Record and manage player performance in assigned games.</p>
              </div>

              <button
                className="secondary-button"
                type="button"
                onClick={() => loadBoxScores(boxScoreSearch, boxScorePage)}
                disabled={boxScoreLoading}
              >
                {boxScoreLoading ? 'Loading...' : 'Refresh Box Scores'}
              </button>
            </div>

            {boxScoreError && (
              <p className="error-message">{boxScoreError}</p>
            )}

            {boxScoreMessage && (
              <p className="success-message">{boxScoreMessage}</p>
            )}

            {/* SCORER ONLY: ADD AND EDIT BOX SCORES */}
            {user?.role === 'scorer' && (
              <section className="form-card">
                <h3>
                  {editingBoxScoreId !== null
                    ? 'Edit Box Score'
                    : 'Add New Box Score'}
                </h3>

                <form onSubmit={handleSaveBoxScore}>
                  <div className="form-grid">
                    <div>
                      <label htmlFor="box_game_id">Game</label>
                      <select
                        id="box_game_id"
                        name="game_id"
                        value={boxScoreForm.game_id}
                        onChange={(e) => {
                          setBoxScoreForm((previous) => ({
                            ...previous,
                            game_id: e.target.value,
                            player_id: '',
                          }));
                        }}
                        disabled={editingBoxScoreId !== null}
                        required
                      >
                        <option value="">Select a game</option>

                        {boxScoreGames
                          .filter((game) => game.status !== 'completed')
                          .map((game) => (
                            <option key={game.id} value={game.id}>
                              {game.home_team} vs {game.away_team} —{' '}
                              {game.game_date}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="box_player_id">Player</label>
                      <select
                        id="box_player_id"
                        name="player_id"
                        value={boxScoreForm.player_id}
                        onChange={handleBoxScoreFormChange}
                        disabled={
                          editingBoxScoreId !== null ||
                          !boxScoreForm.game_id
                        }
                        required
                      >
                        <option value="">Select a player</option>

                        {eligibleBoxScorePlayers.map((player) => (
                          <option key={player.id} value={player.id}>
                            {player.player_name} - {player.team_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="box_points">Points</label>
                      <input
                        id="box_points"
                        name="points"
                        type="number"
                        min="0"
                        step="1"
                        value={boxScoreForm.points}
                        onChange={handleBoxScoreFormChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="box_rebounds">Rebounds</label>
                      <input
                        id="box_rebounds"
                        name="rebounds"
                        type="number"
                        min="0"
                        step="1"
                        value={boxScoreForm.rebounds}
                        onChange={handleBoxScoreFormChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="box_assists">Assists</label>
                      <input
                        id="box_assists"
                        name="assists"
                        type="number"
                        min="0"
                        step="1"
                        value={boxScoreForm.assists}
                        onChange={handleBoxScoreFormChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      type="submit"
                      className="primary-button"
                      disabled={boxScoreSaving}
                    >
                      {boxScoreSaving
                        ? 'Saving...'
                        : editingBoxScoreId !== null
                          ? 'Update Box Score'
                          : 'Save Box Score'}
                    </button>

                    {editingBoxScoreId !== null && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={cancelBoxScoreEdit}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </section>
            )}

            {/* SEARCH BOX SCORES */}
            <form className="search-form" onSubmit={handleBoxScoreSearch}>
              <input
                type="search"
                placeholder="Search player or team..."
                value={boxScoreSearch}
                onChange={(e) => setBoxScoreSearch(e.target.value)}
              />

              <button type="submit" className="primary-button">
                Search
              </button>
            </form>

            <div className="team-count">
              {boxScorePagination.total_records || 0} box score(s) found
            </div>

            {/* BOX SCORE TABLE */}
            {boxScoreLoading ? (
              <p className="empty-message">Loading box scores...</p>
            ) : boxScores.length === 0 ? (
              <p className="empty-message">No box scores found.</p>
            ) : (
              <div className="stats-table-wrapper">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>Team</th>
                      <th>Jersey</th>
                      <th>Game Date</th>
                      <th>Points</th>
                      <th>Rebounds</th>
                      <th>Assists</th>
                      {user?.role === 'scorer' && <th>Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {boxScores.map((score) => (
                      <tr key={score.id}>
                        <td>{score.player_name}</td>
                        <td>{score.team_name}</td>
                        <td>{score.jersey_number}</td>
                        <td>{score.game_date}</td>
                        <td>{score.points}</td>
                        <td>{score.rebounds}</td>
                        <td>{score.assists}</td>

                        {user?.role === 'scorer' && (
                          <td>
                            <button
                              type="button"
                              className="edit-button"
                              onClick={() => handleEditBoxScore(score)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDeleteBoxScore(score.id)}
                              disabled={boxScoreDeleteLoading}
                            >
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* BOX SCORE PAGINATION */}
            {boxScorePagination.total_pages > 1 && (
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={boxScorePage <= 1 || boxScoreLoading}
                  onClick={async () => {
                    const nextPage = boxScorePage - 1;
                    setBoxScorePage(nextPage);
                    await loadBoxScores(boxScoreSearch, nextPage);
                  }}
                >
                  Previous
                </button>

                <span>
                  Page {boxScorePagination.current_page} of{' '}
                  {boxScorePagination.total_pages}
                </span>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={
                    boxScorePage >= boxScorePagination.total_pages ||
                    boxScoreLoading
                  }
                  onClick={async () => {
                    const nextPage = boxScorePage + 1;
                    setBoxScorePage(nextPage);
                    await loadBoxScores(boxScoreSearch, nextPage);
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}

        {/* PLAYER STATISTICS */}
        <section className="statistics-section">
          <div className="section-heading">
            <div>
              <h2>Player Statistics</h2>
              <p>
                Player performance and per-game averages from completed games.
              </p>
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={loadStats}
              disabled={statsLoading}
            >
              {statsLoading ? 'Loading...' : 'Refresh Statistics'}
            </button>
          </div>

          {statsError && (
            <p className="error-message">{statsError}</p>
          )}

          {statsLoading ? (
            <p className="empty-message">
              Loading player statistics...
            </p>
          ) : playerStats.length === 0 ? (
            <p className="empty-message">
              No player statistics available yet.
            </p>
          ) : (
            <div className="stats-table-wrapper">
              <table className="stats-table">
                <thead>
                  <tr>
                    <th>Player</th>
                    <th>Team</th>
                    <th>Jersey</th>
                    <th>Position</th>
                    <th>Games</th>
                    <th>PPG</th>
                    <th>RPG</th>
                    <th>APG</th>
                  </tr>
                </thead>

                <tbody>
                  {playerStats.map((player) => (
                    <tr key={player.id}>
                      <td>{player.player_name}</td>
                      <td>{player.team_name}</td>
                      <td>{player.jersey_number}</td>
                      <td>{player.position}</td>
                      <td>{player.games_played}</td>
                      <td>{formatAverage(player.average_points)}</td>
                      <td>{formatAverage(player.average_rebounds)}</td>
                      <td>{formatAverage(player.average_assists)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* TEAM STANDINGS */}
        <section className="statistics-section">
          <div className="section-heading">
            <div>
              <h2>Team Standings</h2>
              <p>Team rankings based on completed games.</p>
            </div>

            <button
              className="secondary-button"
              type="button"
              onClick={loadStandings}
              disabled={standingsLoading}
            >
              {standingsLoading ? 'Loading...' : 'Refresh Standings'}
            </button>
          </div>

          {standingsError && (
            <p className="error-message">{standingsError}</p>
          )}

          {standingsLoading ? (
            <p className="empty-message">
              Loading team standings...
            </p>
          ) : teamStandings.length === 0 ? (
            <p className="empty-message">
              No team standings available yet.
            </p>
          ) : (
            <div className="stats-table-wrapper">
              <table className="stats-table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>GP</th>
                    <th>W</th>
                    <th>L</th>
                    <th>PF</th>
                    <th>PA</th>
                    <th>DIFF</th>
                  </tr>
                </thead>

                <tbody>
                  {teamStandings.map((team) => (
                    <tr key={team.id}>
                      <td>{team.team_name}</td>
                      <td>{Number(team.games_played)}</td>
                      <td>{Number(team.wins)}</td>
                      <td>{Number(team.losses)}</td>
                      <td>{Number(team.points_for)}</td>
                      <td>{Number(team.points_against)}</td>
                      <td>{Number(team.point_difference)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* LEAGUE LEADERS */}
        <section className="statistics-section">
          <div className="section-heading">
            <div>
              <h2>League Leaders</h2>
              <p>Top five players in each statistical category.</p>
            </div>
          </div>

          <div className="leaders-grid">
            <LeaderList
              title="Points Leaders"
              leaders={leagueLeaders.points}
              statistic="PPG"
            />

            <LeaderList
              title="Rebounds Leaders"
              leaders={leagueLeaders.rebounds}
              statistic="RPG"
            />

            <LeaderList
              title="Assists Leaders"
              leaders={leagueLeaders.assists}
              statistic="APG"
            />
          </div>
        </section>
      </section>


      <footer className="app-footer">
        StatLumina Basketball Team Management System
      </footer>
    </main>
  );
}
