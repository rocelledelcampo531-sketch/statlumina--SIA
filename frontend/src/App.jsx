
import { useEffect, useState } from 'react';
import { api } from './api.js';
import './App.css';

const emptyForm = {
  team_name: '',
  barangay: '',
  coach: '',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === 'admin';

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

  // Load teams after the user has logged in.
  useEffect(() => {
    if (user) {
      loadTeams('');
    } else {
      setTeams([]);
    }
  }, [user]);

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
      setPassword('');
      setUsername('');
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
      setTeams([]);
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

  // Put the selected team's information into the form.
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

  // Cancel editing.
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

  // Show a loading screen while checking the login session.
  if (checkingSession) {
    return (
      <div className="loading-screen">
        <h2>🏀 StatLumina</h2>
        <p>Checking your session...</p>
      </div>
    );
  }

  // LOGIN PAGE
  if (!user) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-icon">🏀</div>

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
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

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
              <strong>Scorer 1</strong>
              <p>Username: scorer1</p>
              <p>Password: scorer123</p>
            </div>

            <div className="account-item">
              <strong>Scorer 2</strong>
              <p>Username: scorer2</p>
              <p>Password: scorer123</p>
            </div>
          </div>

          <p className="login-footer">
            Authorized users only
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
            <strong>{user.username}</strong>
            <span className={`role-label ${user.role}`}>
              {user.role}
            </span>
          </div>

          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <section className="dashboard-content">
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
            {loading ? 'Refreshing...' : '↻ Refresh Teams'}
          </button>
        </div>

        {error && <p className="error-message">{error}</p>}
        {message && <p className="success-message">{message}</p>}

        {/* ADMIN ONLY: ADD AND EDIT TEAMS */}
        {isAdmin && (
          <section className="form-card">
            <h3>{editingId !== null ? 'Edit Team' : 'Add New Team'}</h3>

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

        {/* SEARCH */}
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
                  <div className="team-icon">🏀</div>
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
      </section>

      <footer className="app-footer">
        StatLumina Basketball Team Management System
      </footer>
    </main>
  );
}
